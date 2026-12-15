import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import worker, { buildOriginRequest, rewriteResponse } from '../cloudflare/worker.js'
import {
  assembleCloudflareBundle,
  buildHeaders,
  buildHtml,
  buildRedirects,
  normalizeWebPath,
  validateOrigin,
  wranglerConfig,
} from '../cloudflare/build.mjs'

const env = { ORIGIN: 'https://panel.example.com', ORIGIN_SECRET: 's3' }

test('proxies API to origin with forwarded headers', () => {
  const req = new Request('https://edge.example.com/app/api/load?lu=1', {
    headers: {
      'CF-Connecting-IP': '203.0.113.9',
      Cookie: 's=1',
      Connection: 'keep-alive, X-Hop-Secret',
      'X-Hop-Secret': 'drop-me',
      'X-Forwarded-For': '1.1.1.1',
      Forwarded: 'for=1.2.3.4;host=evil.example',
      'X-Real-IP': '9.9.9.9',
    },
  })
  const out = buildOriginRequest(req, env)
  assert.equal(out.url, 'https://panel.example.com/app/api/load?lu=1')
  assert.equal(out.headers.get('x-forwarded-proto'), 'https')
  assert.equal(out.headers.get('x-forwarded-host'), 'edge.example.com')
  assert.equal(out.headers.get('x-forwarded-for'), '203.0.113.9')
  assert.equal(out.headers.get('cookie'), 's=1')
  assert.equal(out.headers.get('x-nexus-edge-secret'), 's3')
  assert.equal(out.headers.get('connection'), null)
  assert.equal(out.headers.get('x-hop-secret'), null)
  assert.equal(out.headers.get('forwarded'), null)
  assert.equal(out.headers.get('x-real-ip'), null)
})

test('strips spoofed forwarding and edge-secret headers when CF/secret are absent', () => {
  const req = new Request('https://edge.example.com/app/api/load', {
    headers: {
      'X-Forwarded-For': '127.0.0.1',
      'X-Forwarded-Host': 'spoof.example',
      'X-Forwarded-Proto': 'http',
      'X-Forwarded-Port': '8080',
      'X-Real-IP': '127.0.0.1',
      Forwarded: 'for=127.0.0.1',
      'X-Nexus-Edge-Secret': 'forged',
    },
  })
  const out = buildOriginRequest(req, { ORIGIN: 'https://panel.example.com' })
  assert.equal(out.headers.get('x-forwarded-for'), null)
  assert.equal(out.headers.get('x-forwarded-host'), 'edge.example.com')
  assert.equal(out.headers.get('x-forwarded-proto'), 'https')
  assert.equal(out.headers.get('x-forwarded-port'), null)
  assert.equal(out.headers.get('x-real-ip'), null)
  assert.equal(out.headers.get('forwarded'), null)
  assert.equal(out.headers.get('x-nexus-edge-secret'), null)
})

test('blocks double-slash SSRF, traversal, and non-API paths', () => {
  const badUrls = [
    'https://edge.example.com//evil.com/app/api/load',
    'https://edge.example.com//evil.com/steal',
    'https://edge.example.com/app//api/load',
    'https://edge.example.com/app/api/%2e%2e/%2e%2e/secret',
    'https://edge.example.com/app/api/%5cevil',
    'https://edge.example.com/app/api/%ZZ',
    'https://edge.example.com/app/index.html',
    'https://edge.example.com/etc/passwd',
  ]
  for (const url of badUrls) {
    assert.throws(
      () => buildOriginRequest(new Request(url, { headers: { Cookie: 's=1' } }), env),
      url,
    )
  }
  const withWebPath = { ...env, WEB_PATH: '/panel/' }
  assert.equal(
    buildOriginRequest(new Request('https://edge.example.com/panel/apiv3/clients'), withWebPath)
      .url,
    'https://panel.example.com/panel/apiv3/clients',
  )
  assert.throws(
    () => buildOriginRequest(new Request('https://edge.example.com/app/api/load'), withWebPath),
    /path not allowed/,
  )
})

test('keeps POST body', async () => {
  const req = new Request('https://edge.example.com/app/api/save', { method: 'POST', body: 'a=1' })
  assert.equal(await buildOriginRequest(req, env).text(), 'a=1')
})

test('rewrites origin redirects to edge host only and guards malformed Location', () => {
  const req = new Request('https://edge.example.com/app/api/x')
  const r1 = rewriteResponse(
    new Response(null, {
      status: 302,
      headers: { Location: 'https://panel.example.com/app/login' },
    }),
    req,
    env,
  )
  assert.equal(r1.headers.get('location'), 'https://edge.example.com/app/login')
  const r2 = rewriteResponse(
    new Response(null, { status: 302, headers: { Location: 'https://idp.example.org/auth' } }),
    req,
    env,
  )
  assert.equal(r2.headers.get('location'), 'https://idp.example.org/auth')
  const r3 = rewriteResponse(
    new Response(null, { status: 302, headers: { Location: 'http://[invalid' } }),
    req,
    env,
  )
  assert.equal(r3.headers.get('location'), 'http://[invalid')
  const r4 = rewriteResponse(
    new Response(null, { status: 302, headers: { Location: 'javascript:alert(1)' } }),
    req,
    env,
  )
  assert.equal(r4.headers.get('location'), 'javascript:alert(1)')

  // Non-default origin port (:2095) -> default edge port must drop :2095 (and preserve explicit edge port when present)
  const portEnv = { ORIGIN: 'https://origin.internal:2095', ORIGIN_SECRET: 's3' }
  const r5 = rewriteResponse(
    new Response(null, {
      status: 302,
      headers: { Location: 'https://origin.internal:2095/app/login' },
    }),
    new Request('https://edge.example/app/api/x'),
    portEnv,
  )
  assert.equal(r5.headers.get('location'), 'https://edge.example/app/login')

  const r6 = rewriteResponse(
    new Response(null, { status: 302, headers: { Location: '/app/login' } }),
    new Request('https://edge.example:8443/app/api/x'),
    portEnv,
  )
  assert.equal(r6.headers.get('location'), 'https://edge.example:8443/app/login')
})

test('fetch returns 400/403 on bad path and hides internal error details on 502', async () => {
  const bad = await worker.fetch(
    new Request('https://edge.example.com//evil.com/app/api/load'),
    env,
  )
  assert.equal(bad.status, 400)
  assert.equal(bad.headers.get('cache-control'), 'no-store')
  assert.equal(bad.headers.get('x-content-type-options'), 'nosniff')

  const forbidden = await worker.fetch(new Request('https://edge.example.com/secret'), env)
  assert.equal(forbidden.status, 403)

  const misconfigured = await worker.fetch(new Request('https://edge.example.com/app/api/load'), {})
  assert.equal(misconfigured.status, 502)
  const body = await misconfigured.json()
  assert.deepEqual(body, { success: false, msg: 'edge: origin unreachable' })
})

test('missing ORIGIN fails closed', () => {
  assert.throws(() => buildOriginRequest(new Request('https://e/app/api'), {}))
  assert.throws(() =>
    buildOriginRequest(new Request('https://e/app/api'), { ORIGIN: 'ftp://panel.example.com' }),
  )
  assert.throws(() =>
    buildOriginRequest(new Request('https://e/app/api'), {
      ORIGIN: 'https://user:pass@panel.example.com',
    }),
  )
})

test('web path normalization, origin validation, headers, and redirects', () => {
  assert.equal(normalizeWebPath('panel'), '/panel/')
  assert.equal(normalizeWebPath('/'), '/')
  assert.equal(normalizeWebPath(undefined), '/app/')
  assert.throws(() => normalizeWebPath('/a/../b/'))

  assert.equal(validateOrigin('https://panel.example.com/'), 'https://panel.example.com')
  assert.throws(() => validateOrigin('https://panel.example.com/app'))
  assert.throws(() => validateOrigin('https://user:pass@panel.example.com'))
  assert.throws(() => validateOrigin('javascript:alert(1)'))

  assert.equal(buildRedirects('/'), '')
  assert.equal(buildRedirects('/app/'), '/ /app/ 302\n/app /app/ 302\n')

  const headers = buildHeaders('/app/')
  assert.match(headers, /X-Frame-Options: DENY/)
  assert.match(headers, /X-Content-Type-Options: nosniff/)
  assert.match(headers, /Referrer-Policy: no-referrer/)
  assert.match(headers, /Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\)/)
  assert.match(headers, /\/app\/assets\/\*[\s\S]*immutable/)
  assert.match(
    headers,
    /\/app\/assets\/favicon\.ico\n {2}! Cache-Control\n {2}Cache-Control: public, max-age=86400/,
  )

  const { appHtml, fallbackHtml } = buildHtml(
    '<head><script>window.BASE_URL="{{ .BASE_URL }}"</script></head>',
    '/app/',
  )
  assert.match(appHtml, /window\.BASE_URL="\/app\/"/)
  assert.doesNotMatch(appHtml, /<base /)
  assert.match(fallbackHtml, /<base href="\/app\/">/)

  const c = wranglerConfig({ webPath: '/app/', origin: 'https://p', name: 'n' })
  assert.deepEqual(c.assets.run_worker_first, [
    '/app/api',
    '/app/api/*',
    '/app/apiv2',
    '/app/apiv2/*',
    '/app/apiv3',
    '/app/apiv3/*',
  ])
  assert.equal(c.assets.not_found_handling, 'single-page-application')
  assert.equal(c.vars.WEB_PATH, '/app/')
})

test('assembleCloudflareBundle handles WEB_PATH=/ without 302 loop or double-write corruption', () => {
  const work = mkdtempSync(join(tmpdir(), 'sui-cf-test-'))
  try {
    const distDir = join(work, 'dist')
    const outRoot = join(work, 'cf-root')
    const outSub = join(work, 'cf-sub')
    mkdirSync(join(distDir, 'assets'), { recursive: true })
    writeFileSync(
      join(distDir, 'index.html'),
      '<!doctype html><head><title>t</title><script>window.BASE_URL="{{ .BASE_URL }}"</script></head>',
    )
    writeFileSync(join(distDir, 'assets', 'favicon.ico'), 'ico')

    assembleCloudflareBundle({
      distDir,
      outDir: outRoot,
      webPath: '/',
      origin: 'https://panel.example.com',
      name: 'root-worker',
    })
    assert.equal(existsSync(join(outRoot, 'public', '_redirects')), false)
    const rootIndex = readFileSync(join(outRoot, 'public', 'index.html'), 'utf8')
    assert.match(rootIndex, /window\.BASE_URL="\/"/)
    assert.match(rootIndex, /<base href="\/">/)
    assert.equal((rootIndex.match(/<base /g) || []).length, 1)

    assembleCloudflareBundle({
      distDir,
      outDir: outSub,
      webPath: '/panel/',
      origin: 'https://panel.example.com/',
      name: 'sub-worker',
    })
    assert.equal(
      readFileSync(join(outSub, 'public', '_redirects'), 'utf8'),
      '/ /panel/ 302\n/panel /panel/ 302\n',
    )
    assert.match(
      readFileSync(join(outSub, 'public', 'panel', 'index.html'), 'utf8'),
      /window\.BASE_URL="\/panel\/"/,
    )
    assert.match(
      readFileSync(join(outSub, 'public', 'index.html'), 'utf8'),
      /<base href="\/panel\/">/,
    )
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
})
