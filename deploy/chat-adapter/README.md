# LaravelSEO chat origin

The public LaravelSEO Worker calls `https://seo-ai.izdrail.com/api/chat` with the Worker secret `SEO_AI_UPSTREAM_TOKEN`. Its existing Cloudflare Tunnel matches that hostname and path (`^/api/chat$`) and forwards to `http://127.0.0.1:11439` on the connector host. No catalog, embedding, or other inference routes are exposed. Do not repoint the tunnel to the private, multi-model gateway directly.

Install `laravelseo-chat-adapter.py` at `/usr/local/libexec/laravelseo-chat-adapter.py` and the unit at `/etc/systemd/system/laravelseo-chat-adapter.service`. Provision a random 32-byte token encoded as 64 hex characters in the Cloudflare Worker secret and a root-only `/etc/laravelseo-chat-adapter/token`; do not put it in code, a request body, or a manual test transcript. The origin listens only on loopback. It pins the model to `gemma4:e2b`, forwards text-only user/assistant messages to the existing private gateway, and allows one request at a time with a ten-second gap between starts. It caps message history and response tokens. These limits protect the planner shared by internal apps.

Verify the public contract without putting a secret in shell history:

```sh
curl -sS -o /dev/null -w '%{http_code}\n' -X POST https://seo-ai.izdrail.com/api/chat
# 401
curl -sS -o /dev/null -w '%{http_code}\n' https://seo-ai.izdrail.com/api/tags
# 404
```

For a real reply, use `https://laravelseo.com/agent`. It calls its own same-origin endpoint, which keeps the bearer credential server-side. To roll back an edge change, restore the prior Worker version. Remove only the explicit `seo-ai` tunnel route and its CNAME if the adapter needs to be taken offline. Do not restore the wildcard, modify `ai.izdrail.com`, or restart the model server for this adapter.
