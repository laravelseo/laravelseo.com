import type { APIRoute } from 'astro';
import {
  fetchUpstreamChat,
  UpstreamUnavailableError,
} from '../../lib/chat-upstream.mjs';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await request.text();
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
    upstream = await fetchUpstreamChat(JSON.stringify(payload));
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
    const detail = await upstream.text().catch(() => '');
    return new Response(JSON.stringify({ error: `Upstream error: ${upstream.status}`, detail }), {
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
