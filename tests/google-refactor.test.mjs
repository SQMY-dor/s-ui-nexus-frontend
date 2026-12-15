import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  getStorageBoolean,
  getStorageEnum,
  getStorageItem,
  getStorageJson,
  removeStorageItem,
  setStorageItem,
  setStorageJson,
} from '../src/composables/useStorage.ts'
import { RandomUtil } from '../src/plugins/randomUtil.ts'
import {
  INVALID_LOGIN,
  errorToMsg,
  isInvalidLogin,
  normalizeResponse,
} from '../src/plugins/response.ts'
import { createClient, randomConfigs, shuffleConfigs, updateConfigs } from '../src/types/clients.ts'
import { createDnsServer } from '../src/types/dns.ts'
import { createEndpoint } from '../src/types/endpoints.ts'
import { createInbound } from '../src/types/inbounds.ts'
import { createOutbound } from '../src/types/outbounds.ts'
import { createSrv } from '../src/types/services.ts'

const ROOT_DIR = fileURLToPath(new URL('..', import.meta.url))
const SRC_DIR = join(ROOT_DIR, 'src')

function walkFiles(dir, predicate, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(full, predicate, out)
    } else if (predicate(full)) {
      out.push(full)
    }
  }
  return out
}

function createMemoryStorage() {
  const map = new Map()
  return {
    get length() {
      return map.size
    },
    clear() {
      map.clear()
    },
    getItem(key) {
      return map.has(key) ? map.get(key) : null
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null
    },
    removeItem(key) {
      map.delete(key)
    },
    setItem(key, value) {
      map.set(String(key), String(value))
    },
  }
}

test('useStorage safely reads, writes, validates, and recovers from corrupt or throwing localStorage', () => {
  const prevDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    const store = createMemoryStorage()
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: store,
    })

    assert.equal(getStorageItem('missing', 'fallback'), 'fallback')
    assert.equal(setStorageItem('theme', 'dark'), true)
    assert.equal(getStorageItem('theme', 'system'), 'dark')
    assert.equal(removeStorageItem('theme'), true)
    assert.equal(getStorageItem('theme', 'system'), 'system')

    // Boolean parsing + corrupt recovery
    assert.equal(setStorageItem('sui-drawer-rail', 'true'), true)
    assert.equal(getStorageBoolean('sui-drawer-rail', false), true)
    assert.equal(setStorageItem('sui-drawer-rail', 'false'), true)
    assert.equal(getStorageBoolean('sui-drawer-rail', true), false)
    assert.equal(setStorageItem('sui-drawer-rail', 'corrupt-value'), true)
    assert.equal(getStorageBoolean('sui-drawer-rail', false), false)

    // Enum parsing + corrupt recovery
    const modes = ['light', 'dark', 'system']
    assert.equal(setStorageItem('theme', 'light'), true)
    assert.equal(getStorageEnum('theme', modes, 'system'), 'light')
    assert.equal(setStorageItem('theme', 'purple-neon'), true)
    assert.equal(getStorageEnum('theme', modes, 'system'), 'system')

    // JSON parsing + validation + corrupt JSON recovery
    assert.equal(setStorageJson('reloadItems', ['sys', 'cpu']), true)
    assert.deepEqual(
      getStorageJson('reloadItems', [], (v) => Array.isArray(v)),
      ['sys', 'cpu'],
    )
    assert.equal(setStorageItem('reloadItems', '{not valid json'), true)
    assert.deepEqual(getStorageJson('reloadItems', ['default']), ['default'])
    assert.equal(setStorageItem('reloadItems', '{"not":"array"}'), true)
    assert.deepEqual(
      getStorageJson('reloadItems', ['default'], (v) => Array.isArray(v)),
      ['default'],
    )

    // Throwing storage (private mode / quota exceeded) never throws
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: {
        getItem() {
          throw new Error('SecurityError')
        },
        setItem() {
          throw new Error('QuotaExceededError')
        },
        removeItem() {
          throw new Error('SecurityError')
        },
      },
    })
    assert.equal(getStorageItem('theme', 'system'), 'system')
    assert.equal(setStorageItem('theme', 'dark'), false)
    assert.equal(removeStorageItem('theme'), false)
    assert.deepEqual(getStorageJson('reloadItems', ['safe']), ['safe'])
  } finally {
    if (prevDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', prevDescriptor)
    } else {
      delete globalThis.localStorage
    }
  }
})

test('response helpers normalize envelopes, detect invalid login, and redact raw error HTML', () => {
  assert.deepEqual(normalizeResponse({ success: true, msg: 'saved', obj: { id: 1 } }), {
    success: true,
    msg: 'saved',
    obj: { id: 1 },
    warning: undefined,
  })
  assert.equal(normalizeResponse({ success: false, msg: INVALID_LOGIN }).msg, INVALID_LOGIN)
  assert.equal(isInvalidLogin(normalizeResponse({ success: false, msg: INVALID_LOGIN })), true)
  assert.equal(isInvalidLogin(normalizeResponse({ success: true, msg: INVALID_LOGIN })), false)
  assert.equal(isInvalidLogin(null), false)
  assert.equal(isInvalidLogin(undefined), false)

  const err401 = errorToMsg({ response: { status: 401, data: 'Unauthorized' } })
  assert.equal(isInvalidLogin(err401), true)

  const err400 = errorToMsg({
    response: { status: 400, data: { success: false, msg: 'duplicate tag' } },
  })
  assert.equal(err400.success, false)
  assert.equal(err400.msg, 'duplicate tag')

  const errHtml = errorToMsg({
    response: { status: 500, data: '<html>internal secret</html>' },
    toString: () => 'Request failed with status code 500',
  })
  assert.equal(errHtml.success, false)
  assert.equal(errHtml.msg.includes('secret'), false)
})

test('named RandomUtil generators enforce bounds and formats', () => {
  assert.equal(RandomUtil.randomSeq(0), '')
  assert.equal(RandomUtil.randomLowerAndNum(0), '')
  assert.match(RandomUtil.randomSeq(32), /^[0-9a-zA-Z]{32}$/)
  assert.match(RandomUtil.randomLowerAndNum(32), /^[0-9a-z]{32}$/)
  assert.match(
    RandomUtil.randomUUID(),
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  )
  for (let i = 0; i < 50; i++) {
    const val = RandomUtil.randomIntRange(10, 20)
    assert.ok(val >= 10 && val <= 20)
  }
  assert.equal(Buffer.from(RandomUtil.randomShadowsocksPassword(16), 'base64').length, 16)
  const shortIds = RandomUtil.randomShortId()
  assert.equal(shortIds.length, 24)
  assert.equal(shortIds[0], '')
})

test('all domain type factories clone defaults cleanly without aliasing nested state', () => {
  const clientA = createClient({ name: 'alice', inbounds: [1] })
  const clientB = createClient({ name: 'bob' })
  clientA.inbounds.push(2)
  assert.deepEqual(clientB.inbounds, [])
  assert.equal(clientA.config?.vless?.name, 'alice')
  const cfgs = randomConfigs('carol')
  updateConfigs(cfgs, 'dave')
  assert.equal(cfgs.vless.name, 'dave')
  assert.equal(cfgs.mixed.username, 'dave')
  const oldPw = cfgs.trojan.password
  shuffleConfigs(cfgs, 'trojan')
  assert.equal(typeof cfgs.trojan.password, 'string')
  assert.equal(cfgs.trojan.password?.length, 10)
  assert.notEqual(oldPw, undefined)

  const inA = createInbound('anytls', { tag: 'in-1' })
  const inB = createInbound('anytls', { tag: 'in-2' })
  if ('padding_scheme' in inA && 'padding_scheme' in inB) {
    inA.padding_scheme.push('extra')
    assert.equal(inB.padding_scheme.includes('extra'), false)
  }

  const outA = createOutbound('tor', { tag: 'tor-1' })
  const outB = createOutbound('tor', { tag: 'tor-2' })
  outA.torrc.Custom = '1'
  assert.equal(outB.torrc.Custom, undefined)

  const epA = createEndpoint('wireguard', { tag: 'wg-1' })
  const epB = createEndpoint('wireguard', { tag: 'wg-2' })
  epA.peers?.push({ public_key: 'test' })
  assert.equal(epB.peers?.length, 0)

  const dnsA = createDnsServer('https', { tag: 'dns-1' })
  const dnsB = createDnsServer('https', { tag: 'dns-2' })
  if (dnsA.headers && dnsB.headers) {
    dnsA.headers.Host = 'a.example'
    assert.equal(dnsB.headers.Host, undefined)
  }

  const srvA = createSrv('ocm', { tag: 'ocm-1' })
  const srvB = createSrv('ocm', { tag: 'ocm-2' })
  if ('users' in srvA && 'users' in srvB && srvA.users && srvB.users) {
    srvA.users.push({ name: 'u', token: 't' })
    assert.equal(srvB.users.length, 0)
  }
})

test('Google-spec static invariants hold across all src/ files and index.html', () => {
  const vueFiles = walkFiles(SRC_DIR, (p) => p.endsWith('.vue'))
  const tsFiles = walkFiles(SRC_DIR, (p) => p.endsWith('.ts'))
  const styleFiles = walkFiles(
    SRC_DIR,
    (p) => p.endsWith('.scss') || p.endsWith('.css') || p.endsWith('.vue'),
  )

  assert.ok(vueFiles.length > 100, 'Expected full set of Vue SFCs')
  assert.ok(tsFiles.length > 30, 'Expected full set of TypeScript modules')

  for (const file of vueFiles) {
    const rel = relative(ROOT_DIR, file)
    const content = readFileSync(file, 'utf8')
    assert.doesNotMatch(content, /<script(?![^>]*\bsetup\b)[^>]*>/, `Non-setup script in ${rel}`)
    assert.doesNotMatch(content, /\bexport\s+default\s*\{/, `Options API export default in ${rel}`)
    assert.doesNotMatch(content, /\bv-html\b/, `Forbidden v-html directive in ${rel}`)
    assert.doesNotMatch(content, /<v-icon\b[^>]*@click/, `Clickable <v-icon @click> in ${rel}`)
  }

  for (const file of [...vueFiles, ...tsFiles]) {
    const rel = relative(ROOT_DIR, file)
    const content = readFileSync(file, 'utf8')
    // Strip single-line and block comments so prose words like "any" don't false-positive.
    const codeOnly = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')
    assert.doesNotMatch(
      codeOnly,
      /:\s*any\b|\bas\s+any\b|<any(?:\[\])?>/,
      `Explicit any type found in ${rel}`,
    )
    assert.doesNotMatch(
      codeOnly,
      /[^=!<>]==[^=]|[^!]!=[^=]/,
      `Non-strict == or != operator found in ${rel}`,
    )
    assert.doesNotMatch(
      codeOnly,
      /\bwindow\.(alert|confirm|prompt)\s*\(/,
      `Native browser dialog call found in ${rel}`,
    )
  }

  for (const file of styleFiles) {
    const rel = relative(ROOT_DIR, file)
    const content = readFileSync(file, 'utf8')
    assert.doesNotMatch(content, /!important\b/, `Forbidden !important found in ${rel}`)
  }

  const namedExportDirs = ['types', 'plugins', 'composables', 'store', 'router']
  for (const dirName of namedExportDirs) {
    const dirFiles = walkFiles(join(SRC_DIR, dirName), (p) => p.endsWith('.ts'))
    for (const file of dirFiles) {
      const rel = relative(ROOT_DIR, file)
      const content = readFileSync(file, 'utf8')
      assert.doesNotMatch(
        content,
        /\bexport\s+default\b/,
        `Forbidden export default in named-only module ${rel}`,
      )
    }
  }

  const indexHtml = readFileSync(join(ROOT_DIR, 'index.html'), 'utf8')
  assert.match(indexHtml, /window\.BASE_URL\s*=\s*"\{\{\s*\.BASE_URL\s*\}\}"/)
  const templateTags = indexHtml.match(/\{\{[^}]*\}\}/g) ?? []
  assert.deepEqual(templateTags, ['{{ .BASE_URL }}'])
})
