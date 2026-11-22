import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- Run the standalone Pages Function tests without workspace tooling.
import { test } from 'node:test'
import { onRequest } from '../functions/cgi-bin/[[path]].js'

test(`forwards each image API request and preserves its body and response`, async (t) => {
  const fetchMock = t.mock.method(globalThis, `fetch`, async (_url, init) => {
    assert.equal(await new Response(init.body).text(), `request body`)
    assert.equal(init.headers.get(`content-type`), `multipart/form-data; boundary=test`)
    assert.equal(init.headers.has(`cookie`), false)
    return new Response(`{"errcode":40164}`, {
      status: 400,
      headers: { 'Content-Type': `text/plain`, 'Access-Control-Allow-Origin': `*` },
    })
  })

  for (const path of [`stable_token`, `media/uploadimg`, `material/add_material`]) {
    const request = new Request(`https://md.example.com/cgi-bin/${path}?access_token=test`, {
      method: `POST`,
      headers: {
        'Content-Type': `multipart/form-data; boundary=test`,
        'Origin': `https://md.example.com`,
        'Cookie': `session=private`,
      },
      body: `request body`,
    })
    const response = await onRequest({ request })
    assert.equal(fetchMock.mock.calls.at(-1).arguments[0], `https://api.weixin.qq.com/cgi-bin/${path}?access_token=test`)
    assert.equal(response.status, 400)
    assert.equal(response.headers.get(`content-type`), `text/plain`)
    assert.equal(response.headers.get(`cache-control`), `no-store`)
    assert.equal(response.headers.has(`access-control-allow-origin`), false)
    assert.equal(await response.text(), `{"errcode":40164}`)
  }
  assert.equal(fetchMock.mock.callCount(), 3)
})

test(`rejects other paths, methods, and cross-origin requests without forwarding`, async (t) => {
  const fetchMock = t.mock.method(globalThis, `fetch`)
  const cases = [
    [new Request(`https://md.example.com/cgi-bin/token`, { method: `POST` }), 404],
    [new Request(`https://md.example.com/cgi-bin/stable_token`), 405],
    [new Request(`https://md.example.com/cgi-bin/stable_token`, {
      method: `POST`,
      headers: { Origin: `https://other.example.com` },
    }), 403],
  ]
  for (const [request, status] of cases) {
    assert.equal((await onRequest({ request })).status, status)
  }
  assert.equal(fetchMock.mock.callCount(), 0)
})
