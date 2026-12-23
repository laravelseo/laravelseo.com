// Shared upstream caller for /api/chat. Plain ESM so `node --test` can import
// it directly (see tests/chat-upstream.test.mjs).

export const UPSTREAM_URL = 'https://seo-ai.izdrail.com/api/chat';

// Cold Ollama model loads are slow before the first byte (18s observed on a
// 3B model after an inference-host restart), so each attempt gets a 30s
// budget instead of hanging on the platform default or giving up early.
export const UPSTREAM_TIMEOUT_MS = 30_000;

// Total attempts: initial try plus one retry. Only 502, timeouts and
// connection failures are retried: those are the transient modes a
// restarting or cold inference host shows. Other statuses (404 unknown
// model, 400 bad payload) are answers, not transients.
export const MAX_ATTEMPTS = 2;

export class UpstreamUnavailableError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'UpstreamUnavailableError';
  }
}

export async function fetchUpstreamChat(body, fetchFn = fetch, token = "") {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetchFn(UPSTREAM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body,
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (res.status === 502 && attempt < MAX_ATTEMPTS) continue;
      return res;
    } catch (err) {
      lastError = err;
    }
  }
  throw new UpstreamUnavailableError('chat upstream unreachable after retry', {
    cause: lastError,
  });
}
