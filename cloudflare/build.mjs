// Build the Cloudflare Workers bundle: node cloudflare/build.mjs
// Env: WEB_PATH (panel web path, default /app/), ORIGIN (https://panel.example.com),
//      WORKER_NAME (default s-ui-nexus-web), SKIP_VITE=1 to reuse dist/.
// SPDX-License-Identifier: GPL-3.0-only
import { execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, '.cf')

export function normalizeWebPath(p) {
  let v = (p || '/app/').trim()
  if (!v.startsWith('/')) {
    v = '/' + v
  }
  if (!v.endsWith('/')) {
    v += '/'
  }
  if (!/^\/[A-Za-z0-9._~\-/]*$/.test(v) || v.includes('//') || v.includes('..')) {
    throw new Error('invalid WEB_PATH: ' + p)
  }
  return v
}

export function validateOrigin(raw) {
  const trimmed = String(raw ?? '').trim()
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error('ORIGIN must be scheme://host[:port] with no path')
  }
  if (
    (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
    parsed.username ||
    parsed.password ||
    (parsed.pathname && parsed.pathname !== '/') ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error('ORIGIN must be scheme://host[:port] with no path')
  }
  return parsed.origin
}

export function buildRedirects(webPath) {
  if (webPath === '/') {
    return ''
  }
  return `/ ${webPath} 302\n${webPath.slice(0, -1)} ${webPath} 302\n`
}

export function buildHeaders(webPath) {
  return [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  X-Frame-Options: DENY',
    '  Referrer-Policy: no-referrer',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    '  Cache-Control: no-store',
    '',
    `${webPath}assets/*`,
    '  ! Cache-Control',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    `${webPath}assets/favicon.ico`,
    '  ! Cache-Control',
    '  Cache-Control: public, max-age=86400',
    '',
  ].join('\n')
}

export function buildHtml(indexHtml, webPath) {
  const appHtml = indexHtml.replace('{{ .BASE_URL }}', () => webPath)
  const fallbackHtml = appHtml.replace('<head>', () => `<head>\n  <base href="${webPath}">`)
  return { appHtml, fallbackHtml }
}

export function wranglerConfig({ webPath, origin, name }) {
  const api = ['api', 'apiv2', 'apiv3'].flatMap((p) => [webPath + p, webPath + p + '/*'])
  return {
    $schema: '../node_modules/wrangler/config-schema.json',
    name,
    main: '../cloudflare/worker.js',
    compatibility_date: '2026-11-18',
    assets: {
      directory: './public',
      binding: 'ASSETS',
      not_found_handling: 'single-page-application',
      run_worker_first: api,
    },
    vars: { ORIGIN: origin, WEB_PATH: webPath },
  }
}

export function assembleCloudflareBundle({ distDir, outDir = out, webPath, origin, name }) {
  const normalizedPath = normalizeWebPath(webPath)
  const normalizedOrigin = validateOrigin(origin)
  if (!existsSync(join(distDir, 'index.html'))) {
    throw new Error('dist/index.html missing')
  }

  rmSync(outDir, { recursive: true, force: true })
  const pub = join(outDir, 'public')
  const appDir = normalizedPath === '/' ? pub : join(pub, normalizedPath.slice(1))
  mkdirSync(appDir, { recursive: true })
  cpSync(distDir, appDir, { recursive: true })

  const { appHtml, fallbackHtml } = buildHtml(
    readFileSync(join(distDir, 'index.html'), 'utf8'),
    normalizedPath,
  )
  if (normalizedPath === '/') {
    // At root, pub === appDir: write once with <base href="/"> so deep SPA routes resolve ./assets/*.
    writeFileSync(join(pub, 'index.html'), fallbackHtml)
  } else {
    writeFileSync(join(appDir, 'index.html'), appHtml)
    // SPA fallback serves /index.html; its relative ./assets links only resolve under webPath,
    // so the fallback copy pins <base> to webPath.
    writeFileSync(join(pub, 'index.html'), fallbackHtml)
  }

  const redirects = buildRedirects(normalizedPath)
  if (redirects) {
    writeFileSync(join(pub, '_redirects'), redirects)
  }
  writeFileSync(join(pub, '_headers'), buildHeaders(normalizedPath))
  writeFileSync(
    join(outDir, 'wrangler.jsonc'),
    JSON.stringify(
      wranglerConfig({ webPath: normalizedPath, origin: normalizedOrigin, name }),
      null,
      2,
    ) + '\n',
  )
  return { webPath: normalizedPath, origin: normalizedOrigin }
}

function main() {
  const webPath = normalizeWebPath(process.env.WEB_PATH)
  const origin = validateOrigin(process.env.ORIGIN || 'https://panel.example.com')
  const name = process.env.WORKER_NAME || 's-ui-nexus-web'

  if (!process.env.SKIP_VITE) {
    execSync('npx vite build', { cwd: root, stdio: 'inherit' })
  }
  const dist = join(root, 'dist')
  assembleCloudflareBundle({ distDir: dist, outDir: out, webPath, origin, name })
  console.log(
    `Cloudflare bundle ready in .cf/ (web path ${webPath}, origin ${origin}).\nDeploy: npx wrangler deploy -c .cf/wrangler.jsonc`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}
