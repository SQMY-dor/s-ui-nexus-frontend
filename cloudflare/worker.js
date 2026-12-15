// S-UI Nexus edge front end for Cloudflare Workers.
// Static assets are served by Workers Static Assets; only API paths reach this
// script (see run_worker_first in the generated wrangler.jsonc) and are proxied
// to the panel origin so the browser stays same-origin (cookies keep working).
// SPDX-License-Identifier: GPL-3.0-only

const HOP_BY_HOP = [
  'connection',
  'keep-alive',
  'proxy-connection',
  'transfer-encoding',
  'upgrade',
  'te',
  'trailer',
]
const UNTRUSTED_HEADERS = [
  'host',
  'forwarded',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-forwarded-port',
  'x-forwarded-prefix',
  'x-real-ip',
  'x-original-url',
  'x-rewrite-url',
  'x-nexus-edge-secret',
]

class EdgeError extends Error {
  constructor(status, publicMessage, internalMessage = publicMessage) {
    super(internalMessage)
    this.status = status
    this.publicMessage = publicMessage
  }
}

function parseOrigin(raw) {
  if (!raw || typeof raw !== 'string') {
    throw new Error('ORIGIN is not configured')
  }
  const origin = new URL(raw)
  if (origin.protocol !== 'http:' && origin.protocol !== 'https:') {
    throw new Error('ORIGIN must use http or https')
  }
  if (origin.username || origin.password) {
    throw new Error('ORIGIN must not contain credentials')
  }
  return origin
}

function normalizeConfiguredWebPath(raw) {
  let v = String(raw).trim()
  if (!v.startsWith('/')) {
    v = '/' + v
  }
  if (!v.endsWith('/')) {
    v += '/'
  }
  if (!/^\/[A-Za-z0-9._~\-/]*$/.test(v) || v.includes('//') || v.includes('..')) {
    throw new Error('WEB_PATH is invalid')
  }
  return v
}

function validateProxyPath(pathname, env) {
  if (
    !pathname.startsWith('/') ||
    pathname.startsWith('//') ||
    pathname.includes('//') ||
    pathname.includes('\\') ||
    pathname.includes('\0')
  ) {
    throw new EdgeError(400, 'edge: invalid path')
  }
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    throw new EdgeError(400, 'edge: invalid path encoding')
  }
  if (
    decoded.includes('\0') ||
    decoded.includes('\\') ||
    decoded.includes('//') ||
    decoded.split('/').includes('..')
  ) {
    throw new EdgeError(400, 'edge: invalid path')
  }
  if (env && env.WEB_PATH) {
    const webPath = normalizeConfiguredWebPath(env.WEB_PATH)
    const rest = pathname.startsWith(webPath) ? pathname.slice(webPath.length) : null
    if (rest === null || !/^(?:api|apiv2|apiv3)(?:\/|$)/.test(rest)) {
      throw new EdgeError(403, 'edge: path not allowed')
    }
    return
  }
  if (!/^\/(?:[^/]+\/)*(?:api|apiv2|apiv3)(?:\/|$)/.test(pathname)) {
    throw new EdgeError(403, 'edge: path not allowed')
  }
}

export function buildOriginRequest(request, env) {
  const origin = parseOrigin(env?.ORIGIN)
  const incoming = new URL(request.url)
  validateProxyPath(incoming.pathname, env)

  const target = new URL(origin.origin)
  target.pathname = incoming.pathname
  target.search = incoming.search
  if (target.origin !== origin.origin) {
    throw new EdgeError(400, 'edge: invalid target origin')
  }

  const headers = new Headers(request.headers)
  const connectionHeader = request.headers.get('connection')
  if (connectionHeader) {
    for (const token of connectionHeader.split(',')) {
      const name = token.trim().toLowerCase()
      if (name) {
        headers.delete(name)
      }
    }
  }
  for (const h of HOP_BY_HOP) {
    headers.delete(h)
  }
  for (const h of UNTRUSTED_HEADERS) {
    headers.delete(h)
  }
  headers.set('X-Forwarded-Proto', 'https')
  headers.set('X-Forwarded-Host', incoming.host)
  const ip = request.headers.get('CF-Connecting-IP')
  if (ip) {
    headers.set('X-Forwarded-For', ip)
  }
  if (env.ORIGIN_SECRET) {
    headers.set('X-Nexus-Edge-Secret', env.ORIGIN_SECRET)
  }

  const hasBody = !['GET', 'HEAD'].includes(request.method)
  return new Request(target.toString(), {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    redirect: 'manual',
    ...(hasBody ? { duplex: 'half' } : {}),
  })
}

export function rewriteResponse(response, request, env) {
  const location = response.headers.get('Location')
  if (!location) {
    return response
  }
  let origin
  let loc
  try {
    origin = parseOrigin(env?.ORIGIN)
    loc = new URL(location, origin)
  } catch {
    return response
  }
  if ((loc.protocol !== 'http:' && loc.protocol !== 'https:') || loc.host !== origin.host) {
    return response
  }
  const incoming = new URL(request.url)
  loc.protocol = incoming.protocol
  loc.username = ''
  loc.password = ''
  loc.hostname = incoming.hostname
  loc.port = incoming.port
  const headers = new Headers(response.headers)
  headers.set('Location', loc.toString())
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export default {
  async fetch(request, env) {
    try {
      const upstream = await fetch(buildOriginRequest(request, env))
      return rewriteResponse(upstream, request, env)
    } catch (err) {
      const status = err instanceof EdgeError ? err.status : 502
      const msg = err instanceof EdgeError ? err.publicMessage : 'edge: origin unreachable'
      return new Response(JSON.stringify({ success: false, msg }), {
        status,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }
  },
}
