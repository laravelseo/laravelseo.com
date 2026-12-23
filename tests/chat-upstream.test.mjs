import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchUpstreamChat,
  MAX_ATTEMPTS,
  UPSTREAM_TIMEOUT_MS,
} from '../src/lib/chat-upstream.mjs';

const okResponse = () => new Response('{"ok":true}', { status: 200 });
const badGateway = () => new Response('Bad Gateway', { status: 502 });

test('cold-load budget is 30s per attempt', () => {
  assert.equal(UPSTREAM_TIMEOUT_MS, 30_000);
});

test('returns the response when the first attempt succeeds', async () => {
  let calls = 0;
  const res = await fetchUpstreamChat('{}', async () => {
    calls++;
    return okResponse();
  });
  assert.equal(res.status, 200);
  assert.equal(calls, 1);
});

test('retries once on 502 and returns the recovery', async () => {
  let calls = 0;
  const res = await fetchUpstreamChat('{}', async () => {
    calls++;
    return calls === 1 ? badGateway() : okResponse();
  });
  assert.equal(res.status, 200);
  assert.equal(calls, 2);
});

test('returns the last 502 when every attempt fails with 502', async () => {
  let calls = 0;
  const res = await fetchUpstreamChat('{}', async () => {
    calls++;
    return badGateway();
  });
  assert.equal(res.status, 502);
  assert.equal(calls, MAX_ATTEMPTS);
});

test('retries once on timeout/connection failure and then succeeds', async () => {
  let calls = 0;
  const res = await fetchUpstreamChat('{}', async () => {
    calls++;
    if (calls === 1) {
      const err = new Error('The operation timed out');
      err.name = 'TimeoutError';
      throw err;
    }
    return okResponse();
  });
  assert.equal(res.status, 200);
  assert.equal(calls, 2);
});

test('throws UpstreamUnavailableError when the upstream stays unreachable', async () => {
  let calls = 0;
  await assert.rejects(
    fetchUpstreamChat('{}', async () => {
      calls++;
      throw new Error('connect ECONNREFUSED');
    }),
    (err) => {
      assert.equal(err.name, 'UpstreamUnavailableError');
      assert.ok(err.cause instanceof Error);
      return true;
    },
  );
  assert.equal(calls, MAX_ATTEMPTS);
});

test('does not retry non-502 error statuses', async () => {
  let calls = 0;
  const res = await fetchUpstreamChat('{}', async () => {
    calls++;
    return new Response('{"error":"model not found"}', { status: 404 });
  });
  assert.equal(res.status, 404);
  assert.equal(calls, 1);
});

test('sends POST JSON with an abort signal that has not fired', async () => {
  let seen;
  await fetchUpstreamChat('{"a":1}', async (url, init) => {
    seen = { url, init };
    return okResponse();
  });
  assert.match(seen.url, /^https:\/\/seo-ai\.izdrail\.com\/api\/chat$/);
  assert.equal(seen.init.method, 'POST');
  assert.equal(seen.init.headers['Content-Type'], 'application/json');
  assert.equal(seen.init.body, '{"a":1}');
  assert.ok(seen.init.signal instanceof AbortSignal);
  assert.equal(seen.init.signal.aborted, false);
});

test('sets server-only bearer auth without changing the body', async () => {
  const res = await fetchUpstreamChat('{"stream":true}', async (url, init) => {
    assert.equal(url, 'https://seo-ai.izdrail.com/api/chat');
    assert.equal(init.headers.Authorization, 'Bearer test-only-value');
    assert.equal(init.body, '{"stream":true}');
    return okResponse();
  }, 'test-only-value');
  assert.equal(res.status, 200);
});
