import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'
import { panelURL } from '../src/plugins/certs.ts'
import { withNexus } from '../src/locales/nexus.ts'

// Allow importing locale files that use extensionless relative imports (e.g. `import en from './en'`)
const tsExtLoader =
  'data:text/javascript,' +
  encodeURIComponent(`
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context)
  } catch (err) {
    if (specifier.startsWith('.')) {
      return nextResolve(specifier + '.ts', context)
    }
    throw err
  }
}
`)
register(tsExtLoader)

const readSrc = (rel) => readFileSync(new URL(`../src/${rel}`, import.meta.url), 'utf8')

const flatten = (obj, prefix = '') => {
  const out = {}
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(out, flatten(value, path))
    } else {
      out[path] = value
    }
  }
  return out
}

test('all 9 locales have exact key parity, non-empty strings, security.passkey, and matching placeholders', async () => {
  const localeFiles = [
    ['en', '../src/locales/en.ts'],
    ['fa', '../src/locales/fa.ts'],
    ['vi', '../src/locales/vi.ts'],
    ['zhHans', '../src/locales/zhcn.ts'],
    ['zhHant', '../src/locales/zhtw.ts'],
    ['ru', '../src/locales/ru.ts'],
    ['ja', '../src/locales/ja.ts'],
    ['fr', '../src/locales/fr.ts'],
    ['la', '../src/locales/la.ts'],
  ]

  const merged = {}
  for (const [code, spec] of localeFiles) {
    const mod = await import(new URL(spec, import.meta.url).href)
    merged[code] = flatten(withNexus(code, mod.default))
  }

  const enKeys = Object.keys(merged.en).sort()
  assert.ok(enKeys.includes('security.passkey'), 'en must define security.passkey')
  assert.ok(enKeys.includes('actions.apply'), 'en must define actions.apply')

  for (const [code, dict] of Object.entries(merged)) {
    const keys = Object.keys(dict).sort()
    assert.deepEqual(keys, enKeys, `locale ${code} key set must match en exactly`)

    for (const key of enKeys) {
      const value = dict[key]
      assert.equal(typeof value, 'string', `${code}:${key} must be a string`)
      assert.ok(value.trim().length > 0, `${code}:${key} must be non-empty`)
      const enPlaceholders = (merged.en[key].match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort()
      const locPlaceholders = (value.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort()
      assert.deepEqual(locPlaceholders, enPlaceholders, `${code}:${key} placeholders must match en`)
    }
  }

  const indexSrc = readSrc('locales/index.ts')
  assert.match(indexSrc, /try\s*\{\s*return localStorage\.getItem/)
})

test('AppBar, Drawer, and Login match e2e theme selectors, POST logout, and safe OIDC/Passkey handling', () => {
  const appBar = readSrc('layouts/default/AppBar.vue')
  assert.doesNotMatch(appBar, /mdi-moon-waning-crescent/)
  assert.match(appBar, /mdi-weather-night/)
  assert.match(appBar, /Theme:\s*\$\{t\(/)

  const drawer = readSrc('layouts/default/Drawer.vue')
  assert.match(drawer, /logout as logoutSession/)
  assert.match(drawer, /if \(loggingOut\.value\) \{\s*return\s*\}/)
  const httputil = readSrc('plugins/httputil.ts')
  assert.match(httputil, /HttpUtils\.post\('api\/logout',\s*\{\}\)/)

  const login = readSrc('views/Login.vue')
  assert.doesNotMatch(login, /mdi-moon-waning-crescent/)
  assert.match(login, /mdi-weather-night/)
  assert.match(login, /Theme:\s*\$\{t\(/)
  assert.match(login, /parsed\.protocol === 'https:' \|\| parsed\.protocol === 'http:'/)
  assert.match(login, /window\.location\.assign\(safeUrl\)/)
  assert.match(login, /!window\.PublicKeyCredential \|\| !navigator\.credentials\?\.get/)
  assert.match(login, /push\.error\(/)
})

test('Settings.vue fixes inverted restart redirect, honors webNginx via panelURL, and guards async/NaN states', () => {
  const settings = readSrc('views/Settings.vue')
  assert.doesNotMatch(settings, /if\s*\(\s*url\s*!==\s*['"]['"]\s*\)/)
  assert.match(settings, /import\s*\{\s*panelURL\s*\}\s*from\s*'@\/plugins\/certs'/)
  assert.match(settings, /webNginx === 'true'/)
  assert.match(
    settings,
    /webCertFile\s*\?\?\s*''\)\s*!==\s*''\s*&&\s*\(settings\.value\.webKeyFile\s*\?\?\s*''\)\s*!==\s*''/,
  )
  assert.match(settings, /parsed\.protocol === 'https:' \|\| parsed\.protocol === 'http:'/)
  assert.match(settings, /finally\s*\{\s*loading\.value = false\s*\}/)
  assert.match(settings, /Number\.isFinite\(/)

  // Verify panelURL matches Settings restart contract
  assert.equal(
    panelURL({
      domain: 'panel.example.com',
      port: '2095',
      path: '/app',
      tls: true,
      behindNginx: true,
      fallbackHost: '127.0.0.1',
      page: 'settings',
    }),
    'https://panel.example.com/app/settings',
  )
  assert.equal(
    panelURL({
      domain: '',
      port: '2095',
      path: 'app',
      tls: false,
      behindNginx: false,
      fallbackHost: '192.168.1.10',
      page: 'settings',
    }),
    'http://192.168.1.10:2095/app/settings',
  )
})

test('Tools.vue uses POST api/keypairs, resolves download URLs against BASE_URL, and prevents stale file inputs', () => {
  const tools = readSrc('views/Tools.vue')
  assert.match(tools, /HttpUtils\.post\('api\/keypairs'/)
  assert.doesNotMatch(tools, /HttpUtils\.get\('api\/keypairs'/)
  assert.match(tools, /resolveApiUrl\(path\)/)
  assert.match(tools, /noopener,noreferrer/)
  assert.match(tools, /input\.value = ''/)

  // Verify URL resolution semantics across BASE_URL + trailing-slash routes
  const resolveApiUrl = (path, base, href) => {
    const normalizedBase = base.endsWith('/') ? base : `${base}/`
    const baseUrl = new URL(normalizedBase, href)
    return new URL(path.replace(/^\/+/, ''), baseUrl).toString()
  }
  assert.equal(
    resolveApiUrl('api/getdb', '/app/', 'https://example.com/app/settings?tab=tools'),
    'https://example.com/app/api/getdb',
  )
  assert.equal(
    resolveApiUrl('api/getdb', '/app/', 'https://example.com/app/settings/'),
    'https://example.com/app/api/getdb',
  )
  assert.equal(
    resolveApiUrl('api/singbox-config', '/app', 'https://example.com/app/nested/page/'),
    'https://example.com/app/api/singbox-config',
  )
  assert.equal(
    resolveApiUrl('api/getdb', './', 'http://localhost:3000/settings?tab=tools'),
    'http://localhost:3000/api/getdb',
  )
})

test('Basics, Dns, and Rules eliminate while(lastLoad===0) loops and direct Pinia mutations', () => {
  for (const file of ['views/Basics.vue', 'views/Dns.vue', 'views/Rules.vue']) {
    const src = readSrc(file)
    assert.doesNotMatch(
      src,
      /while\s*\(\s*Data\(\)\.lastLoad\s*===?\s*0\s*\)/,
      `${file} must not busy-wait`,
    )
    assert.doesNotMatch(
      src,
      /return\s*<Config>\s*Data\(\)\.config/,
      `${file} must not bind computed directly to Pinia config`,
    )
    assert.match(src, /watch\(/, `${file} must reactively watch store config`)
  }

  const basics = readSrc('views/Basics.vue')
  assert.doesNotMatch(basics, /v-model="appConfig\.experimental\.v2ray_api\.stats\./)
  assert.match(basics, /ensureV2rayStats/)

  const rules = readSrc('views/Rules.vue')
  assert.doesNotMatch(
    rules,
    /if \(!\('rules' in data\)/,
    'Rules computed must have no side effects',
  )
  assert.doesNotMatch(
    rules,
    /if \(!\('rule_set' in data\)/,
    'Rulesets computed must have no side effects',
  )
  assert.match(rules, /existingTags\.add\(rs\.tag\)/)
})

test('Analytics and Logs guard NaN dates, use numeric timestamp sort, and serialize concurrent loads', () => {
  const analytics = readSrc('views/Analytics.vue')
  assert.doesNotMatch(analytics, /\.sort\(\s*\)/, 'Analytics must not use lexicographic sort()')
  assert.match(analytics, /\.sort\(\(a,\s*b\)\s*=>\s*a\s*-\s*b\)/)
  assert.match(analytics, /Number\.isFinite\(ms\)/)
  assert.match(analytics, /let loadRequest = 0/)
  assert.match(analytics, /let detailRequest = 0/)

  const logs = readSrc('views/Logs.vue')
  assert.match(logs, /Number\.isFinite\(ms\)/)
  assert.match(logs, /let loadRequest = 0/)
})

test('Outbounds bounds checkAllOutbounds concurrency; Admins/Domains/Nodes/Services/Clients guard async, timers, dates, and double icons', () => {
  const outbounds = readSrc('views/Outbounds.vue')
  assert.doesNotMatch(outbounds, /Promise\.all\(list\.map\(/)
  assert.match(outbounds, /MAX_CONCURRENT_CHECKS/)

  const admins = readSrc('views/Admins.vue')
  assert.match(admins, /Number\.isFinite\(parsedTs\)/)
  assert.match(admins, /onBeforeUnmount\(/)
  assert.match(admins, /clearTimeout\(editReloadTimer\)/)

  const domains = readSrc('views/Domains.vue')
  assert.match(domains, /isSafeHttpUrl/)
  assert.match(domains, /statusLoading\.value = false/)

  const clients = readSrc('views/Clients.vue')
  assert.match(clients, /readStoredItemsPerPage/)
  assert.match(clients, /Number\.isFinite\(expiry\)/)

  // No double-icon <v-btn icon="mdi-..."><v-icon ...> anti-pattern in fixed views
  for (const file of [
    'views/Admins.vue',
    'views/Domains.vue',
    'views/Nodes.vue',
    'views/Services.vue',
  ]) {
    const src = readSrc(file)
    assert.doesNotMatch(
      src,
      /<v-btn\b[^>]*\bicon="mdi-[^"]+"[^>]*>\s*<v-icon\b/,
      `${file} should not render duplicate icons on v-btn`,
    )
  }
})
