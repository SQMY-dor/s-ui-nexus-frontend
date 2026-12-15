import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  applyBulkClientChanges,
  bucketTrafficStats,
  buildClientSubUrl,
  buildSingboxProfileUrl,
  canonicalHostPrefix,
  cidrHost,
  clonePlain,
  deduplicateTag,
  extractRouteBlock,
  findFreeWgIP,
  isRedactedWgSecret,
  isValidWgKey,
  nextUniqueHostName,
  parseRealityKeypair,
  parseRulesetImportLines,
  parseTlsPemOutput,
  parseWgKeypair,
  predefinedToRows,
  recomputeRulesetPreviewExists,
  resolveApiUrl,
  rowsToPredefined,
  selectTargetClients,
  sortNumericIds,
  urlToRulesetTag,
  validateExternalHttpUrl,
  validateInbound,
} from '../src/layouts/modals/modalUtils.ts'

const readModal = (name) =>
  readFileSync(new URL(`../src/layouts/modals/${name}`, import.meta.url), 'utf8')

test('WireGuard helpers: strict CIDR host parsing, canonical IPv6, free IP search, and key validation', () => {
  assert.equal(cidrHost('10.66.66.0/24', 1), '10.66.66.1/32')
  assert.equal(cidrHost('10.66.66.0/24', 2), '10.66.66.2/32')
  assert.equal(cidrHost('10.66.66.0/30', 2), '10.66.66.2/32')
  assert.equal(cidrHost('10.66.66.0/30', 3), '') // broadcast
  assert.equal(cidrHost('10.66.66.0/', 2), '') // empty prefix bits must not parse as /0
  assert.equal(cidrHost('10.66.66.0/24/extra', 2), '')
  assert.equal(cidrHost('10.66.66.0x1/24', 2), '')
  assert.equal(cidrHost('fd66:66:66::/64', 2), 'fd66:66:66:0:0:0:0:2/128')
  assert.equal(cidrHost('fd66:66:66:zzzz::/64', 2), '')
  assert.equal(cidrHost('1:2:3:4:5:6:7:8::/64', 2), '')

  assert.equal(canonicalHostPrefix('fd66:66:66:0:0:0:0:2/128'), 'fd66:66:66::2/128')
  assert.equal(canonicalHostPrefix('10.66.66.2/32'), '10.66.66.2/32')

  const endpoint = {
    address: ['10.66.66.1/32', 'fd66:66:66::1/128'],
    tunnel_ipv4_cidr: '10.66.66.0/24',
    tunnel_ipv6_cidr: 'fd66:66:66::/64',
    peers: [
      { assigned_ipv4: '10.66.66.2/32', assigned_ipv6: 'fd66:66:66::2/128' },
      { runtime_allowed_ips: ['10.66.66.3/32', 'fd66:66:66:0:0:0:0:3/128'] },
    ],
  }
  assert.equal(findFreeWgIP(endpoint, false), '10.66.66.4/32')
  assert.equal(findFreeWgIP(endpoint, true), 'fd66:66:66:0:0:0:0:4/128')

  // /30 where server took .2 leaves .1 available for peer
  assert.equal(
    findFreeWgIP(
      { address: ['10.66.66.2/32'], tunnel_ipv4_cidr: '10.66.66.0/30', peers: [] },
      false,
    ),
    '10.66.66.1/32',
  )
  assert.equal(
    findFreeWgIP({ address: ['10.66.66.1/32'], tunnel_ipv4_cidr: '', peers: [] }, false),
    '',
  )

  const validKey = 'A'.repeat(43) + '='
  assert.equal(isValidWgKey(validKey), true)
  assert.equal(isValidWgKey('Invalid wireguard private key: bad length'), false)
  assert.equal(isRedactedWgSecret('[redacted]'), true)
  assert.equal(isRedactedWgSecret('••••••••'), true)
  assert.equal(isRedactedWgSecret(validKey), false)

  assert.deepEqual(parseWgKeypair([`PrivateKey: ${validKey}`, `PublicKey: ${validKey}`]), {
    private_key: validKey,
    public_key: validKey,
  })
  assert.deepEqual(parseWgKeypair(['Failed to generate wireguard keypair']), {
    private_key: '',
    public_key: '',
  })
})

test('ClientEditBulk helpers: model==="all" selection, deep clone immutability, predictable enable, numeric sort', () => {
  const storeClients = [
    {
      id: 1,
      name: 'a',
      group: 'vip',
      enable: true,
      volume: 10 * 1024 ** 3,
      up: 100,
      down: 200,
      expiry: 2000,
      inbounds: [10, 2],
    },
    {
      id: 2,
      name: 'b',
      group: 'std',
      enable: false,
      volume: 10 * 1024 ** 3,
      up: 10 * 1024 ** 3,
      down: 1,
      expiry: 500,
      inbounds: [1],
    },
  ]
  const snapshot = JSON.stringify(storeClients)

  // model === 'all' with empty values selects all clients
  const allTargets = selectTargetClients(storeClients, { model: 'all', values: [] })
  assert.equal(allTargets.length, 2)
  assert.equal(selectTargetClients(storeClients, { model: 'none', values: [] }).length, 0)
  assert.deepEqual(
    selectTargetClients(storeClients, { model: 'group', values: ['vip'] }).map((c) => c.id),
    [1],
  )
  assert.deepEqual(
    selectTargetClients(storeClients, { model: 'client', values: [2] }).map((c) => c.id),
    [2],
  )

  // Disabling works explicitly and does NOT mutate live store objects
  const disabled = applyBulkClientChanges(
    allTargets,
    'change_limits',
    { enable: false, addDays: 0, addVolume: 0, inboundTags: [] },
    1000,
  )
  assert.deepEqual(
    disabled.map((c) => c.enable),
    [false, false],
  )
  assert.equal(JSON.stringify(storeClients), snapshot)

  // Null enable leaves each client's enable flag untouched while extending volume/days
  const extendedOnly = applyBulkClientChanges(
    allTargets,
    'change_limits',
    { enable: null, addDays: 1, addVolume: 5, inboundTags: [] },
    1000,
  )
  assert.deepEqual(
    extendedOnly.map((c) => c.enable),
    [true, false],
  )
  assert.equal(extendedOnly[0].volume, 15 * 1024 ** 3)
  assert.equal(extendedOnly[0].expiry, 2000 + 86400)
  assert.equal(JSON.stringify(storeClients), snapshot)

  // Enabling re-enables clients that are now within limits after adding quota/days
  const reenabled = applyBulkClientChanges(
    allTargets,
    'change_limits',
    { enable: true, addDays: 1, addVolume: 5, inboundTags: [] },
    1000,
  )
  assert.deepEqual(
    reenabled.map((c) => c.enable),
    [true, true],
  )

  // Numeric sort on inbounds ([1, 2, 10], not [1, 10, 2])
  const withInbounds = applyBulkClientChanges(
    allTargets,
    'add_inbounds',
    { enable: null, addDays: 0, addVolume: 0, inboundTags: [1, 10, 2, 20] },
    1000,
  )
  assert.deepEqual(withInbounds[0].inbounds, [1, 2, 10, 20])
  assert.deepEqual(withInbounds[1].inbounds, [1, 2, 10, 20])
  assert.equal(JSON.stringify(storeClients), snapshot)

  // Negative addVolume clamps at 0 instead of going negative
  const clamped = applyBulkClientChanges(
    allTargets,
    'change_limits',
    { enable: null, addDays: -100, addVolume: -50, inboundTags: [] },
    1000,
  )
  assert.equal(clamped[0].volume, 0)
  assert.equal(clamped[0].expiry, 0)
  assert.deepEqual(sortNumericIds([10, 2, 1, 20]), [1, 2, 10, 20])
})

test('OutboundBulk tag deduplication covers both existing tags and batch collisions', () => {
  const used = new Set(['direct', 'node', 'node-1', 'ep-wg'])
  assert.equal(deduplicateTag('node', 'vless', used), 'node-2')
  assert.equal(deduplicateTag('node', 'vless', used), 'node-3')
  assert.equal(deduplicateTag('ep-wg', 'trojan', used), 'ep-wg-1')
  assert.equal(deduplicateTag('  ', 'vmess', used), 'vmess')
  assert.equal(deduplicateTag('', 'vmess', used), 'vmess-1')
})

test('Inbound validation handles Tun, port bounds, and OnlyTLS (with inline tls support)', () => {
  const onlyTls = ['hysteria', 'hysteria2', 'tuic', 'naive', 'anytls']
  assert.equal(validateInbound({ type: 'direct', tag: 'd1', listen_port: 1080 }, onlyTls), true)
  assert.equal(validateInbound({ type: 'direct', tag: '   ', listen_port: 1080 }, onlyTls), false)
  assert.equal(validateInbound({ type: 'direct', tag: 'd1', listen_port: 0 }, onlyTls), false)
  assert.equal(validateInbound({ type: 'direct', tag: 'd1', listen_port: 70000 }, onlyTls), false)
  assert.equal(validateInbound({ type: 'tun', tag: 'tun-in' }, onlyTls), true)
  assert.equal(
    validateInbound({ type: 'hysteria2', tag: 'hy2', listen_port: 8443, tls_id: 0 }, onlyTls),
    false,
  )
  assert.equal(
    validateInbound({ type: 'hysteria2', tag: 'hy2', listen_port: 8443, tls_id: 3 }, onlyTls),
    true,
  )
  assert.equal(
    validateInbound(
      { type: 'hysteria2', tag: 'hy2', listen_port: 8443, tls_id: 0, tls: { enabled: true } },
      onlyTls,
    ),
    true,
  )
})

test('RuleImport & RulesetImport validate external http(s) URLs, route blocks, and deduplicate tags', () => {
  assert.ok(validateExternalHttpUrl('https://raw.githubusercontent.com/example/rules.json'))
  assert.ok(validateExternalHttpUrl('http://example.com/rules.json'))
  for (const bad of [
    '',
    '   ',
    '/app/api/tokens',
    'api/getdb',
    'javascript:alert(1)',
    'data:application/json,{}',
    'file:///etc/passwd',
    'httpfoo',
    'http://',
  ]) {
    assert.equal(validateExternalHttpUrl(bad), null, `should reject ${bad}`)
  }

  assert.equal(extractRouteBlock({ rules: 'not-an-array' }), null)
  assert.equal(extractRouteBlock({ route: { rule_set: 42 } }), null)
  assert.deepEqual(
    extractRouteBlock({ route: { rules: [{ action: 'reject' }, null], final: 'direct' } }),
    { rules: [{ action: 'reject' }], final: 'direct' },
  )

  assert.equal(urlToRulesetTag('https://example.com/path/geoip-cn.srs'), 'geoip-cn')
  assert.equal(urlToRulesetTag('https://example.com/'), 'example.com')

  const parsed = parseRulesetImportLines(
    [
      'https://host1.example/geoip-cn.srs',
      'https://host2.example/geoip-cn.srs', // duplicate tag in batch
      'https://host1.example/geosite-ads.srs', // already exists
      'javascript:alert(1)',
      'httpinvalid',
    ].join('\n'),
    ['geosite-ads'],
    'binary',
  )
  assert.equal(parsed.length, 3)
  assert.deepEqual(
    parsed.map((i) => [i.tag, i.exists]),
    [
      ['geoip-cn', false],
      ['geoip-cn', true],
      ['geosite-ads', true],
    ],
  )
  // Deleting the first geoip-cn promotes the second one from skipped to new
  const afterDelete = recomputeRulesetPreviewExists(parsed.slice(1), ['geosite-ads'])
  assert.deepEqual(
    afterDelete.map((i) => [i.tag, i.exists]),
    [
      ['geoip-cn', false],
      ['geosite-ads', true],
    ],
  )
})

test('QrCode URI builders encode #name fragment and guard empty client', () => {
  assert.equal(buildClientSubUrl('https://sub.example/s/', {}), '')
  assert.equal(buildSingboxProfileUrl('https://sub.example/s/', {}), '')
  const url = buildSingboxProfileUrl('https://sub.example/s/', {
    subId: 'abc123',
    name: 'Alice #1 100% 日本',
  })
  assert.equal(
    url,
    'sing-box://import-remote-profile?url=' +
      encodeURIComponent('https://sub.example/s/abc123?format=json') +
      '#' +
      encodeURIComponent('Alice #1 100% 日本'),
  )
})

test('Stats bucketing includes final bucket up to now and exact boundary timestamps', () => {
  const nowMs = 3_600_000 // 1h in ms, 360 buckets of 10s each
  const res = bucketTrafficStats(
    [
      { direction: true, dateTime: 3600, traffic: 500 }, // exact `now` boundary in bucket 360
      { direction: false, dateTime: 3590, traffic: 300 }, // exact boundary of bucket 359
    ],
    nowMs,
    1,
    360,
  )
  assert.equal(res.stepTimes.length, 360)
  assert.equal(res.uplinkData[359], 500)
  assert.equal(res.downlinkData[358], 300)
})

test('DNS predefined row helpers avoid duplicate-key collisions, prototype pollution, and preserve edits cleanly', () => {
  let id = 1
  const rows = predefinedToRows({ localhost: ['127.0.0.1', '::1'] }, () => id++)
  assert.deepEqual(rows, [{ id: 1, name: 'localhost', value: '127.0.0.1, ::1' }])
  assert.equal(nextUniqueHostName(rows), 'host-2')
  rows.push({ id: id++, name: 'host-2', value: '10.0.0.1, 10.0.0.2' })
  rows.push({ id: id++, name: '__proto__', value: '1.2.3.4' })
  rows.push({ id: id++, name: 'constructor', value: '5.6.7.8' })
  rows.push({ id: id++, name: 'prototype', value: '9.9.9.9' })
  const out = rowsToPredefined(rows)
  assert.deepEqual(out, {
    localhost: ['127.0.0.1', '::1'],
    'host-2': ['10.0.0.1', '10.0.0.2'],
  })
  assert.equal(Object.prototype.hasOwnProperty.call(out, '__proto__'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(out, 'constructor'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(out, 'prototype'), false)
  assert.equal(rowsToPredefined([]), undefined)
  assert.equal(rowsToPredefined([{ name: '__proto__', value: '1.2.3.4' }]), undefined)
})

test('TLS PEM & Reality keypair parsers reject error strings without clobbering state', () => {
  assert.deepEqual(parseTlsPemOutput(['Failed to generate TLS keypair: bad host']), {
    privateKey: [],
    certificate: [],
  })
  const pem = parseTlsPemOutput([
    '-----BEGIN PRIVATE KEY-----',
    'KEYDATA',
    '-----END PRIVATE KEY-----',
    '-----BEGIN CERTIFICATE-----',
    'CERTDATA',
    '-----END CERTIFICATE-----',
  ])
  assert.equal(pem.privateKey.length, 3)
  assert.equal(pem.certificate.length, 3)

  assert.deepEqual(parseRealityKeypair(['PrivateKey: priv123', 'PublicKey: pub456']), {
    privateKey: 'priv123',
    publicKey: 'pub456',
  })
  assert.deepEqual(parseRealityKeypair(['Failed to generate Reality keypair']), {
    privateKey: '',
    publicKey: '',
  })

  assert.equal(
    resolveApiUrl('api/getdb?exclude=stats', '/panel/'),
    '/panel/api/getdb?exclude=stats',
  )
  assert.equal(resolveApiUrl('api/getdb', '/panel'), '/panel/api/getdb')
  assert.equal(resolveApiUrl('api/getdb'), './api/getdb')
  const orig = { a: [1, 2] }
  const copy = clonePlain(orig)
  copy.a.push(3)
  assert.deepEqual(orig.a, [1, 2])
})

test('Source-level regression checks across fixed modals', () => {
  const endpoint = readModal('Endpoint.vue')
  assert.doesNotMatch(endpoint, /HttpUtils\.get\(['"]api\/keypairs['"]/)
  assert.match(
    endpoint,
    /HttpUtils\.post\(['"]api\/keypairs['"],\s*\{\s*k:\s*['"]wireguard['"],\s*o:\s*trimmedKey\s*\}/,
  )
  assert.doesNotMatch(endpoint, /t\(['"]error['"]\)/)

  const editBulk = readModal('ClientEditBulk.vue')
  assert.doesNotMatch(editBulk, /:disabled="selectedClients\.values\.length == 0"/)
  assert.match(editBulk, /finally\s*\{/)

  const outBulk = readModal('OutboundBulk.vue')
  assert.doesNotMatch(outBulk, /\.forEach\(\s*async/)
  assert.match(outBulk, /for\s*\(\s*let index = 0;/)

  const tls = readModal('Tls.vue')
  assert.match(tls, /structuredClone\(defaultOutTls\.utls\)/)
  assert.match(tls, /structuredClone\(defaultInTls\.alpn\)/)
  assert.match(tls, /structuredClone\(defaultInTls\.cipher_suites\)/)
  assert.match(tls, /<EchVue\s+:i-tls="inTls"\s+:o-tls="outTls"\s*\/>/)
  assert.doesNotMatch(tls, /o:\s*this\.inTls\.server_name\s*\?\?\s*"''"/)
  assert.match(tls, /showRealityKey\s*\?\s*'text'\s*:\s*'password'/)
  assert.doesNotMatch(tls, /t\(['"]error['"]\)/)

  const inbound = readModal('Inbound.vue')
  assert.match(inbound, /:\s*\{\s*id,\s*tag:\s*tag,\s*\.\.\.keep\s*\}/)
  assert.match(inbound, /:disabled="loading \|\| !validate"/)

  const dns = readModal('Dns.vue')
  assert.doesNotMatch(dns, /@input="update_pds_/)

  const ruleImport = readModal('RuleImport.vue')
  assert.match(ruleImport, /validateExternalHttpUrl/)
  assert.match(ruleImport, /credentials:\s*'omit'/)

  const stats = readModal('Stats.vue')
  assert.match(stats, /stopLiveTimer\(\)/)
  assert.match(stats, /onBeforeUnmount\(/)

  const certIssue = readModal('CertIssue.vue')
  assert.match(certIssue, /finally\s*\{\s*stopTimer\(\)/)

  const client = readModal('Client.vue')
  assert.match(client, /revealedSecrets\[key \+ '-pw'\]/)
  assert.doesNotMatch(client, /\.sort\(\)/)

  const token = readModal('Token.vue')
  assert.match(token, /await loadData\(\)/)
})
