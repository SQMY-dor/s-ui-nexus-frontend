import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  REDACTED_SECRET,
  applyWireGuardPrivateKeyInput,
  applyWireGuardPskInput,
  clearWireGuardPsk,
  cloneDefault,
  formatDuration,
  getStableItemKey,
  isPlainObject,
  isRedactedSecret,
  isSafeObjectKey,
  isStoredSecretRedacted,
  isVisibleSecret,
  parseDuration,
  parseKeyValueMap,
  parsePlainObjectJson,
  parsePortList,
  parsePortListFromTokens,
  readEditableSecret,
  serializeKeyValueMap,
  updateWebSocketHostHeader,
} from '../src/components/helpers.ts'

const componentsDir = fileURLToPath(new URL('../src/components', import.meta.url))

function listFilesRecursive(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(full))
    } else {
      out.push(full)
    }
  }
  return out
}

function readComponent(relPath) {
  return readFileSync(join(componentsDir, relPath), 'utf8')
}

test('WebSocket Host header setter preserves custom headers on update and clear', () => {
  assert.deepEqual(
    updateWebSocketHostHeader({ 'X-Auth': 'token', 'User-Agent': 'custom' }, 'cdn.example.com'),
    { 'X-Auth': 'token', 'User-Agent': 'custom', Host: 'cdn.example.com' },
  )
  assert.deepEqual(updateWebSocketHostHeader({ 'X-Auth': 'token', Host: 'cdn.example.com' }, ''), {
    'X-Auth': 'token',
  })
  assert.equal(updateWebSocketHostHeader({ Host: 'cdn.example.com' }, ''), undefined)
  assert.equal(updateWebSocketHostHeader(undefined, ''), undefined)
  assert.deepEqual(updateWebSocketHostHeader(undefined, 'a.example.com'), { Host: 'a.example.com' })
})

test('WireGuard secret helpers never leak redacted/bullet values into editable inputs and preserve clear semantics', () => {
  assert.equal(isRedactedSecret(REDACTED_SECRET), true)
  assert.equal(isRedactedSecret('••••••••••••••••'), true)
  assert.equal(isVisibleSecret(REDACTED_SECRET), false)
  assert.equal(isVisibleSecret('••••••••••••••••'), false)
  assert.equal(isVisibleSecret('real-base64-key'), true)
  assert.equal(readEditableSecret(REDACTED_SECRET), '')
  assert.equal(readEditableSecret('••••••••••••••••'), '')
  assert.equal(readEditableSecret('real-base64-key'), 'real-base64-key')

  // Server private key flow
  const endpoint = { private_key: REDACTED_SECRET, private_key_set: true }
  assert.equal(isStoredSecretRedacted(endpoint.private_key, endpoint.private_key_set), true)
  applyWireGuardPrivateKeyInput(endpoint, 'new-key-123', true)
  assert.equal(endpoint.private_key, 'new-key-123')
  assert.equal(endpoint.private_key_set, true)
  applyWireGuardPrivateKeyInput(endpoint, '', true)
  assert.equal(endpoint.private_key, REDACTED_SECRET)
  assert.equal(endpoint.private_key_set, true)

  const newEndpoint = { private_key: '', private_key_set: false }
  applyWireGuardPrivateKeyInput(newEndpoint, 'fresh-key', false)
  assert.equal(newEndpoint.private_key, 'fresh-key')
  applyWireGuardPrivateKeyInput(newEndpoint, '', false)
  assert.equal(newEndpoint.private_key, '')
  assert.equal(newEndpoint.private_key_set, false)

  // Peer PSK flow with explicit clear semantics
  const peer = { pre_shared_key: REDACTED_SECRET, pre_shared_key_set: true }
  assert.equal(isStoredSecretRedacted(peer.pre_shared_key, peer.pre_shared_key_set), true)
  applyWireGuardPskInput(peer, 'typed-psk', true)
  assert.equal(peer.pre_shared_key, 'typed-psk')
  assert.equal(peer.pre_shared_key_set, true)
  assert.equal('pre_shared_key_clear' in peer, false)
  // Clearing back to empty without clicking Clear restores redacted server secret
  applyWireGuardPskInput(peer, '', true)
  assert.equal(peer.pre_shared_key, REDACTED_SECRET)
  assert.equal(peer.pre_shared_key_set, true)
  // Explicit Clear sets pre_shared_key_clear = true
  clearWireGuardPsk(peer)
  assert.equal(peer.pre_shared_key, '')
  assert.equal(peer.pre_shared_key_set, false)
  assert.equal(peer.pre_shared_key_clear, true)
  assert.equal(
    isStoredSecretRedacted(peer.pre_shared_key, peer.pre_shared_key_set, peer.pre_shared_key_clear),
    false,
  )
  // Empty input after explicit Clear keeps clear flag intact
  applyWireGuardPskInput(peer, '', true)
  assert.equal(peer.pre_shared_key, '')
  assert.equal(peer.pre_shared_key_set, false)
  assert.equal(peer.pre_shared_key_clear, true)
  // Typing a new PSK after Clear removes pre_shared_key_clear
  applyWireGuardPskInput(peer, 'replacement-psk', true)
  assert.equal(peer.pre_shared_key, 'replacement-psk')
  assert.equal(peer.pre_shared_key_set, true)
  assert.equal('pre_shared_key_clear' in peer, false)
})

test('getStableItemKey provides stable identity across editable field mutations without mutating objects', () => {
  const peer1 = { public_key: '' }
  const peer2 = { public_key: '' }
  const k1 = getStableItemKey(peer1, 0)
  const k2 = getStableItemKey(peer2, 1)
  assert.notEqual(k1, k2)
  peer1.public_key = 'abc'
  assert.equal(getStableItemKey(peer1, 0), k1)
  peer1.public_key = 'abcdef'
  assert.equal(getStableItemKey(peer1, 0), k1)
  assert.deepEqual(Object.keys(peer1), ['public_key'])
})

test('cloneDefault deep-clones nested structures without bleeding mutations', () => {
  const source = { alpn: ['h2'], ech: { enabled: true, config: ['a'] } }
  const copy = cloneDefault(source)
  copy.alpn.push('h3')
  copy.ech.config.push('b')
  assert.deepEqual(source.alpn, ['h2'])
  assert.deepEqual(source.ech.config, ['a'])
})

test('Key-value map serialization handles multi-value headers, strict string maps, empty values, and unsafe keys', () => {
  // Multi-value (Headers.vue): preserves duplicate keys even when first value is ""
  const multi = serializeKeyValueMap(
    [
      { name: 'X-Empty', value: '' },
      { name: 'X-Empty', value: 'second' },
      { name: 'toString', value: 'safe-header' },
      { name: '__proto__', value: 'polluted' },
      { name: 'constructor', value: 'polluted' },
      { name: '', value: 'ignored-draft' },
    ],
    true,
  )
  assert.deepEqual(multi, {
    'X-Empty': ['', 'second'],
    toString: 'safe-header',
  })
  assert.equal({}.polluted, undefined)

  // Strict map[string]string (SSMAPI.vue / Tor.vue): never produces string[]
  const strict = serializeKeyValueMap(
    [
      { name: '/ss0', value: 'in-1' },
      { name: '/ss0', value: 'in-2' },
      { name: '/ss1', value: '' },
      { name: 'prototype', value: 'blocked' },
    ],
    false,
  )
  assert.deepEqual(strict, { '/ss0': 'in-2', '/ss1': '' })
  assert.equal(Array.isArray(strict['/ss0']), false)

  // Round-trip parsing
  assert.deepEqual(parseKeyValueMap({ A: ['1', '2'], B: '3' }, true), [
    { name: 'A', value: '1' },
    { name: 'A', value: '2' },
    { name: 'B', value: '3' },
  ])
  assert.deepEqual(parseKeyValueMap({ A: ['1', '2'], B: '3' }, false), [
    { name: 'A', value: '1' },
    { name: 'B', value: '3' },
  ])
  assert.equal(isSafeObjectKey('__proto__'), false)
  assert.equal(isSafeObjectKey('constructor'), false)
  assert.equal(isSafeObjectKey('prototype'), false)
  assert.equal(isSafeObjectKey(''), false)
  assert.equal(isSafeObjectKey('Host'), true)
})

test('parsePortList and parsePortListFromTokens never emit NaN or out-of-range ports', () => {
  assert.deepEqual(
    parsePortList('80, 443, abc, , 70000, -1, 80abc, 0, 65535', ','),
    [80, 443, 0, 65535],
  )
  assert.deepEqual(parsePortList('80\n443\nbad\n8080', '\n'), [80, 443, 8080])
  assert.deepEqual(parsePortListFromTokens(['53', ' 443 ', 'NaN', '99999']), [53, 443])
})

test('parseDuration and formatDuration safely handle units and invalid inputs', () => {
  assert.equal(parseDuration('30s', 's', 5), 30)
  assert.equal(parseDuration('2m', 's', 5), 120)
  assert.equal(parseDuration('1m30s', 's', 5), 90)
  assert.equal(parseDuration('500ms', 'ms', 100), 500)
  assert.equal(parseDuration('2h', 'm', 5), 120)
  assert.equal(parseDuration('invalid', 's', 5), 5)
  assert.equal(parseDuration('', 's', ''), '')
  assert.equal(formatDuration(30, 's', 1), '30s')
  assert.equal(formatDuration(0, 's', 1), undefined)
  assert.equal(formatDuration(Number.NaN, 's', 1), undefined)
  assert.equal(formatDuration('', 'm', 0), undefined)
  assert.equal(formatDuration(0, 'm', 0), '0m')
})

test('parsePlainObjectJson and isPlainObject reject null, arrays, and primitives', () => {
  assert.deepEqual(parsePlainObjectJson(''), {})
  assert.deepEqual(parsePlainObjectJson('{"a": 1}'), { a: 1 })
  assert.equal(parsePlainObjectJson('null'), null)
  assert.equal(parsePlainObjectJson('[1,2]'), null)
  assert.equal(parsePlainObjectJson('"str"'), null)
  assert.equal(parsePlainObjectJson('{bad'), null)
  assert.equal(isPlainObject({}), true)
  assert.equal(isPlainObject(null), false)
  assert.equal(isPlainObject([]), false)
})

test('Static component audits: zero v-html/XSS sinks, zero ChartJS.defaults pollution, zero global querySelector leaks', () => {
  const allFiles = listFilesRecursive(componentsDir)
  assert.ok(allFiles.length >= 64, `Expected >= 64 component files, found ${allFiles.length}`)
  for (const file of allFiles) {
    const content = readFileSync(file, 'utf8')
    assert.doesNotMatch(content, /\bv-html\b/, `v-html found in ${file}`)
    assert.doesNotMatch(
      content,
      /\binnerHTML\b|\bouterHTML\b|document\.write\(/,
      `DOM XSS sink found in ${file}`,
    )
    assert.doesNotMatch(content, /ChartJS\.defaults/, `ChartJS.defaults mutation found in ${file}`)
    assert.doesNotMatch(
      content,
      /document\.querySelector/,
      `Global document.querySelector leak found in ${file}`,
    )
  }
})

test('Targeted SFC regression checks across fixed components', () => {
  // Wireguard & WgPeer & Warp: no created() prop mutation, stable peer key, no bullets in editable v-model
  const wg = readComponent('protocols/Wireguard.vue')
  assert.doesNotMatch(wg, /\bcreated\s*\(\)/)
  assert.doesNotMatch(wg, /:key="peer\.public_key \|\| index"/)
  assert.doesNotMatch(wg, /v-model="data\.private_key"/)

  const wgPeer = readComponent('WgPeer.vue')
  assert.doesNotMatch(wgPeer, /\bcreated\s*\(\)/)
  assert.doesNotMatch(wgPeer, /'••••••••••••••••'/)

  const warp = readComponent('protocols/Warp.vue')
  assert.doesNotMatch(warp, /\bcreated\s*\(\)/)

  // OutTLS & Transport: null safety & deep cloning
  const outTls = readComponent('tls/OutTLS.vue')
  assert.match(outTls, /outbound\?\.tls\?\.ech\?\.config/)
  assert.match(outTls, /cloneDefault\(defaultOutTls\.alpn\)/)
  assert.match(outTls, /cloneDefault\(defaultOutTls\.ech\)/)

  const transport = readComponent('Transport.vue')
  assert.match(
    transport,
    /current !== null &&[\s\S]*current !== undefined &&[\s\S]*typeof current === 'object' &&[\s\S]*Object\.hasOwn\(current, 'type'\)/,
  )

  // DnsRule, Rule, ExpTextarea
  const dnsRule = readComponent('DnsRule.vue')
  assert.match(dnsRule, /v-if="rule\.source_ip_cidr !== undefined"/)
  assert.match(dnsRule, /v-if="rule\.source_ip_is_private !== undefined"/)
  assert.match(dnsRule, /parsePortList\(value, ','\)/)

  const rule = readComponent('Rule.vue')
  assert.match(rule, /:items="outTags\?\.length \? outTags : inTags"/)
  assert.match(rule, /openExpTextarea\(\$t\('rule\.interfaceAddr'\), interfaceOption\)/)
  assert.doesNotMatch(rule, /openExpTextarea\(\$t\('rule\.interfaceAddr'\), 'interface_address'\)/)
  assert.match(rule, /parsePortListFromTokens/)

  const expTextarea = readComponent('ExpTextarea.vue')
  assert.match(expTextarea, /modelValue\?:\s*boolean/)
  assert.match(expTextarea, /'update:modelValue':\s*\[value:\s*boolean\]/)

  // Headers, SSMAPI, Tor: no dual v-model + @input, and reset rows on data prop switch
  for (const rel of ['Headers.vue', 'services/SSMAPI.vue', 'protocols/Tor.vue']) {
    const src = readComponent(rel)
    assert.doesNotMatch(src, /@input="update_/, `Double-update handler still in ${rel}`)
    assert.match(src, /lastDataRef/, `Expected data ref reset tracking in ${rel}`)
    assert.match(
      src,
      /syncFromData\(nextData, true\)/,
      `Expected forced reset on data switch in ${rel}`,
    )
  }

  // Ech.vue: never call t('error') (nested object), uses t('failed') and try/finally
  const ech = readComponent('tls/Ech.vue')
  assert.doesNotMatch(ech, /t\(['"]error['"]\)/)
  assert.match(ech, /t\(['"]failed['"]\)/)
  assert.match(ech, /finally\s*\{\s*loading\.value = false/)

  // SSH, OutShadowTls, Acme, SubJsonExt, DateTime
  const ssh = readComponent('protocols/Ssh.vue')
  assert.doesNotMatch(ssh, /delete this\.\$props\.data\.user/)
  assert.match(ssh, /model\.value\.host_key = v \? \[\] : undefined/)

  const outShadowTls = readComponent('protocols/OutShadowTls.vue')
  assert.match(outShadowTls, /v-if="version > 1"/)

  const acme = readComponent('tls/Acme.vue')
  assert.doesNotMatch(acme, /this\.domains\[0\]/)
  assert.doesNotMatch(acme, /max="65532"/)

  const subJson = readComponent('SubJsonExt.vue')
  assert.match(subJson, /title: 'Site-Private', value: 'geosite-private'/)
  assert.match(subJson, /title: 'IP-Private', value: 'geoip-private'/)

  const dateTime = readComponent('DateTime.vue')
  assert.doesNotMatch(dateTime, /\bid="expiry"/)
  assert.doesNotMatch(dateTime, /\belement="expiry"/)
  assert.doesNotMatch(dateTime, /@input="Input=\$event"/)
})
