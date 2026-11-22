const WECHAT_IMAGE_PATHS = new Set([
  `/cgi-bin/stable_token`,
  `/cgi-bin/media/uploadimg`,
  `/cgi-bin/material/add_material`,
])

export async function onRequest({ request }) {
  const url = new URL(request.url)
  if (!WECHAT_IMAGE_PATHS.has(url.pathname)) {
    return new Response(`Not Found`, { status: 404 })
  }
  if (request.method !== `POST`) {
    return new Response(`Method Not Allowed`, {
      status: 405,
      headers: { Allow: `POST` },
    })
  }

  const origin = request.headers.get(`Origin`)
  if (origin && origin !== url.origin) {
    return new Response(`Forbidden`, { status: 403 })
  }

  const headers = new Headers()
  const contentType = request.headers.get(`Content-Type`)
  if (contentType) {
    headers.set(`Content-Type`, contentType)
  }

  const response = await fetch(`https://api.weixin.qq.com${url.pathname}${url.search}`, {
    method: `POST`,
    headers,
    body: request.body,
    redirect: `manual`,
  })

  const responseHeaders = new Headers({ 'Cache-Control': `no-store` })
  const responseContentType = response.headers.get(`Content-Type`)
  if (responseContentType) {
    responseHeaders.set(`Content-Type`, responseContentType)
  }
  return new Response(response.body, {
    status: response.status,
    headers: responseHeaders,
  })
}
