import test from 'node:test';
import assert from 'node:assert/strict';
import { proxyRequest } from '../src/lib/proxy.ts';

test('readback proxy allows only fixed platform POST routes with a session and same-origin protection', async () => {
  const paths = ['tenants/development/demo/onboarding/mongo-url/reveal', 'tenants/development/demo/credentials/mail/reveal'];
  for (const path of paths) {
    let calls = 0;
    const request = (method = 'POST', origin = 'http://localhost:3002') => new Request('http://localhost:3002/api/explorer/' + path, {
      method, headers: { origin, 'content-type': 'application/json' }, ...(method === 'POST' ? { body: JSON.stringify({ expectedRevision: 1 }) } : {}),
    });
    const transport: typeof fetch = async (url, options) => {
      calls++;
      assert.equal(String(url), 'http://localhost:3003/api/platform/' + path);
      assert.equal(options?.method, 'POST');
      assert.equal(options?.cache, 'no-store');
      return Response.json({ value: 'SECRET_CANARY' });
    };
    assert.equal((await proxyRequest(request(), path.split('/'), null, 'http://localhost:3003', transport)).status, 401);
    assert.equal((await proxyRequest(request('GET'), path.split('/'), 'session', 'http://localhost:3003', transport)).status, 405);
    assert.equal((await proxyRequest(request('POST', 'https://foreign.invalid'), path.split('/'), 'session', 'http://localhost:3003', transport)).status, 403);
    const result = await proxyRequest(request(), path.split('/'), 'session', 'http://localhost:3003', transport);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.equal(calls, 1);
  }
  const club = 'clubs/development/demo/credentials/mail/reveal';
  assert.equal((await proxyRequest(new Request('http://localhost:3002/api/explorer/' + club), club.split('/'), 'session', 'http://localhost:3003')).status, 400);
});
