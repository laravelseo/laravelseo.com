import type { APIRoute } from 'astro';
import {
  fetchUpstreamChat,
  UpstreamUnavailableError,
} from '../../lib/chat-upstream.mjs';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const token = (locals as { runtime?: { env?: { SEO_AI_UPSTREAM_TOKEN?: string } } }).runtime?.env?.SEO_AI_UPSTREAM_TOKEN;
  if (!token) {
    return new Response(JSON.stringify({ error: 'Chat upstream unavailable' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const contentLength = Number(request.headers.get('Content-Length'));
  if (contentLength > 32_768) {
    return new Response(null, { status: 413 });
  }
  const body = await request.text();
  if (new TextEncoder().encode(body).length > 32_768) {
    return new Response(null, { status: 413 });
  }
  if (!body) {
    return new Response(JSON.stringify({ error: 'Empty request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let upstream: Response;
  try {
    upstream = await fetchUpstreamChat(JSON.stringify(payload), fetch, token);
  } catch (err) {
    if (err instanceof UpstreamUnavailableError) {
      return new Response(
        JSON.stringify({
          error: 'Upstream unavailable: timeout or connection failure after one retry',
        }),
        {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }
    throw err;
  }

  if (!upstream.ok || !upstream.body) {
    return new Response(JSON.stringify({ error: `Upstream error: ${upstream.status}` }), {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/x-ndjson',
    },
  });
};
