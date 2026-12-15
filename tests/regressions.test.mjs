import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeResponse } from '../src/plugins/response.ts'
import { parseLogLine, logLevelColor } from '../src/plugins/logs.ts'
import { writeClipboard } from '../src/plugins/clipboard.ts'

test('success without optional fields is accepted; malformed responses are not successes', () => {
  assert.equal(normalizeResponse({ success: true, msg: 'restartSb' }).success, true)
  assert.equal(normalizeResponse({ success: true }).obj, null)
  assert.equal(
    normalizeResponse({ success: true, warning: 'savedButRefreshFailed' }).warning,
    'savedButRefreshFailed',
  )
  for (const value of [null, '', '<html>secret</html>', { success: 'false' }, []]) {
    assert.equal(normalizeResponse(value).success, false)
    assert.ok(!normalizeResponse(value).msg.includes('secret'))
  }
  assert.equal(normalizeResponse({ success: false, msg: 'apply failed' }).msg, 'apply failed')
})

test('log levels and ANSI colors never turn INFO into an error', () => {
  assert.equal(logLevelColor('warn'), 'warning')
  assert.equal(logLevelColor('ERROR'), 'error')
  const line = parseLogLine('\x1b[32m2026/10/02 15:30:00 INFO - closing sing-box\x1b[0m')
  assert.equal(line.level, 'INFO')
  assert.equal(logLevelColor(line.level), 'info')
  assert.equal(line.message, 'closing sing-box')
  assert.equal(parseLogLine('plain text with no level').level, '')
  const multiline = parseLogLine('2026/10/03 08:30:00 WARNING - first line\nsecond line')
  assert.equal(multiline.level, 'WARNING')
  assert.equal(multiline.message, 'first line\nsecond line')
})

test('copy handles HTTPS, denied permission and plain HTTP inside a dialog', async () => {
  let copied = '',
    restored = false,
    removed = false
  const container = {
    appendChild: (field) => {
      assert.equal(field.value, 'test-key')
    },
  }
  const active = {
    closest: () => container,
    focus: () => {
      restored = true
    },
  }
  const field = {
    value: '',
    style: {},
    focus() {},
    select() {},
    setSelectionRange() {},
    remove() {
      removed = true
    },
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { isSecureContext: true, getSelection: () => null },
  })
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      activeElement: active,
      body: {},
      createElement: () => field,
      execCommand: () => {
        copied = field.value
        return true
      },
    },
  })
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      clipboard: {
        writeText: async (text) => {
          copied = text
        },
      },
    },
  })
  assert.equal(await writeClipboard('test-key'), true)
  assert.equal(copied, 'test-key')
  navigator.clipboard.writeText = async () => {
    throw new Error('NotAllowedError')
  }
  assert.equal(await writeClipboard('test-key'), true)
  assert.equal(restored && removed, true)
  window.isSecureContext = false
  navigator.clipboard = undefined
  assert.equal(await writeClipboard('test-key'), true)
  document.execCommand = () => false
  assert.equal(await writeClipboard('test-key'), false)
  assert.equal(await writeClipboard(''), false)
})

test('HTTP 401 and the legacy 200 "Invalid login" body are both an invalid login (s-ui-nexus#24)', async () => {
  const { errorToMsg, isInvalidLogin, INVALID_LOGIN } = await import('../src/plugins/response.ts')
  // Current backend: 401 JSON, with or without a body.
  const unauthorized = errorToMsg({
    response: { status: 401, data: { success: false, msg: INVALID_LOGIN } },
    toString: () => 'AxiosError: Request failed with status code 401',
  })
  assert.equal(isInvalidLogin(unauthorized), true)
  assert.equal(isInvalidLogin(errorToMsg({ response: { status: 401, data: '' } })), true)
  assert.equal(
    isInvalidLogin(
      errorToMsg({ response: { status: 401, data: { success: false, msg: 'invalid token' } } }),
    ),
    true,
  )
  // Legacy backend: 200 body.
  assert.equal(isInvalidLogin(normalizeResponse({ success: false, msg: 'Invalid login' })), true)
  // Not a login problem.
  assert.equal(isInvalidLogin(normalizeResponse({ success: true, msg: 'Invalid login' })), false)
  assert.equal(isInvalidLogin(normalizeResponse({ success: false, msg: 'apply failed' })), false)
  const notFound = errorToMsg({
    response: { status: 404, data: { success: false, msg: 'subscription not found' } },
  })
  assert.equal(notFound.msg, 'subscription not found')
  assert.equal(isInvalidLogin(notFound), false)
  const html = errorToMsg({
    response: { status: 502, data: '<html>secret</html>' },
    toString: () => 'AxiosError: Request failed with status code 502',
  })
  assert.ok(!html.msg.includes('secret'))
  assert.equal(errorToMsg(new Error('Network Error')).msg, 'Error: Network Error')
})

test('panel HTTP clients route 401 to the login handler and use POST logout', async () => {
  const { readFileSync } = await import('node:fs')
  const httputil = readFileSync(new URL('../src/plugins/httputil.ts', import.meta.url), 'utf8')
  assert.match(httputil, /msg = errorToMsg\(e\)/)
  assert.doesNotMatch(httputil, /msg: e\.toString\(\)/)
  assert.match(httputil, /isInvalidLogin\(msg\)/)
  assert.match(httputil, /api\.post\('api\/logout'/)
  assert.match(httputil, /HttpUtils\.post\('api\/logout'/)
  assert.doesNotMatch(httputil, /HttpUtils\.get\('api\/logout'/)
  const webauthn = readFileSync(new URL('../src/plugins/webauthn.ts', import.meta.url), 'utf8')
  assert.match(webauthn, /errorToMsg\(e\)/)
  assert.doesNotMatch(webauthn, /unwrap\(await api\./)
})

test('audit-ci fails closed on audit errors and compares SemVer properly', async () => {
  const { compareSemver, evaluateAudit, parseAuditReport, validatePackageName } =
    await import('../scripts/audit-ci.mjs')

  // Fail-closed report parsing
  assert.throws(() => parseAuditReport(''), /no JSON output/)
  assert.throws(() => parseAuditReport('not json'), /invalid JSON/)
  assert.throws(
    () => parseAuditReport(JSON.stringify({ error: { code: 'E404', summary: 'Not Found' } })),
    /E404: Not Found/,
  )
  assert.throws(
    () =>
      parseAuditReport(
        JSON.stringify({
          statusCode: 404,
          message: '404 Not Found',
          error: { summary: '', detail: '' },
        }),
      ),
    /HTTP 404: 404 Not Found/,
  )
  assert.throws(() => parseAuditReport(JSON.stringify({})), /missing vulnerabilities/)
  assert.throws(
    () => parseAuditReport(JSON.stringify({ vulnerabilities: [] })),
    /missing vulnerabilities/,
  )

  // SemVer 2.0.0 precedence including prereleases and build metadata
  assert.equal(compareSemver('4.0.7', '4.0.7'), 0)
  assert.equal(compareSemver('4.0.7+build.1', '4.0.7+build.2'), 0)
  assert.equal(compareSemver('4.0.10', '4.0.7'), 1)
  assert.equal(compareSemver('4.0.7-alpha.1', '4.0.7'), -1)
  assert.equal(compareSemver('4.0.7', '4.0.7-rc.1'), 1)
  assert.equal(compareSemver('4.0.8-alpha.1', '4.0.7'), 1)
  assert.equal(compareSemver('1.0.0-1', '1.0.0-alpha'), -1)
  assert.equal(compareSemver('1.0.0-alpha', '1.0.0-alpha.1'), -1)
  assert.equal(compareSemver('1.0.0-alpha.2', '1.0.0-alpha.10'), -1)
  assert.throws(() => compareSemver('not-a-version', '1.0.0'), /invalid SemVer/)

  // Package name validation blocks shell injection
  assert.equal(validatePackageName('picomatch'), 'picomatch')
  assert.equal(validatePackageName('@vue/compiler-sfc'), '@vue/compiler-sfc')
  assert.throws(() => validatePackageName('picomatch;id'), /invalid package name/)
  assert.throws(() => validatePackageName('$(whoami)'), /invalid package name/)

  const allow = [
    { id: 'GHSA-test-0001', package: 'picomatch', maxAffected: '4.0.7', reason: 'build-only' },
  ]
  const report = parseAuditReport(
    JSON.stringify({
      vulnerabilities: {
        picomatch: {
          via: [
            {
              url: 'https://github.com/advisories/GHSA-test-0001',
              severity: 'high',
              name: 'picomatch',
              range: '<=4.0.7',
              title: 'ReDoS',
            },
          ],
        },
      },
    }),
  )

  // Prerelease of same version is NOT newer than maxAffected
  const okPre = evaluateAudit({
    report,
    allow,
    auditLevel: 'high',
    getLatestVersion: () => '4.0.7-rc.1',
  })
  assert.deepEqual(okPre.failures, [])
  assert.equal(okPre.allowed.length, 1)

  // Newer release triggers allowlist expiry failure
  const stale = evaluateAudit({
    report,
    allow,
    auditLevel: 'high',
    getLatestVersion: () => '4.0.8',
  })
  assert.equal(stale.failures.length, 1)
  assert.match(stale.failures[0], /picomatch@4\.0\.8 is newer than 4\.0\.7/)

  // Unallowlisted high advisory fails
  const unallowed = evaluateAudit({
    report,
    allow: [],
    auditLevel: 'high',
    getLatestVersion: () => '4.0.7',
  })
  assert.equal(unallowed.failures.length, 1)

  // Invalid AUDIT_LEVEL fails closed
  assert.throws(() =>
    evaluateAudit({ report, allow, auditLevel: 'invalid', getLatestVersion: () => '4.0.7' }),
  )
})

test('RandomUtil stays strictly in bounds even at max entropy and builds valid Reality shortIds', async () => {
  const { RandomUtil } = await import('../src/plugins/randomUtil.ts')

  const seq = RandomUtil.randomSeq(5000)
  assert.equal(seq.length, 5000)
  assert.match(seq, /^[0-9a-zA-Z]{5000}$/)
  assert.equal(seq.includes('undefined'), false)

  const lower = RandomUtil.randomLowerAndNum(5000)
  assert.equal(lower.length, 5000)
  assert.match(lower, /^[0-9a-z]{5000}$/)

  assert.match(
    RandomUtil.randomUUID(),
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  )
  assert.equal(RandomUtil.randomShadowsocksPassword(0), '')
  assert.equal(Buffer.from(RandomUtil.randomShadowsocksPassword(32), 'base64').length, 32)

  // Force maximum possible random bits (0xFFFFFFFF) to verify no off-by-one overflow
  const desc = Object.getOwnPropertyDescriptor(globalThis.crypto, 'getRandomValues')
  try {
    Object.defineProperty(globalThis.crypto, 'getRandomValues', {
      configurable: true,
      writable: true,
      value: (arr) => {
        arr.fill(0xffffffff)
        return arr
      },
    })
    assert.equal(RandomUtil.randomSeq(4), 'ZZZZ')
    assert.equal(RandomUtil.randomLowerAndNum(4), 'zzzz')
    const shortIds = RandomUtil.randomShortId()
    assert.equal(shortIds.length, 24)
    assert.equal(shortIds[0], '')
    for (let i = 1; i < shortIds.length; i++) {
      assert.equal(shortIds[i], 'ffffffffffffffff')
    }
  } finally {
    if (desc) {
      Object.defineProperty(globalThis.crypto, 'getRandomValues', desc)
    } else {
      delete globalThis.crypto.getRandomValues
    }
  }

  // Real entropy shortIds have valid even hex lengths in 2..16 and preserve shortIds[0] === ''
  const realIds = RandomUtil.randomShortId()
  assert.equal(realIds.length, 24)
  assert.equal(realIds[0], '')
  for (let i = 1; i < realIds.length; i++) {
    assert.match(realIds[i], /^[0-9a-f]{2,16}$/)
    assert.equal(realIds[i].length % 2, 0)
  }
})

test('type factories do not alias nested default objects across calls', async () => {
  const { createDnsServer } = await import('../src/types/dns.ts')
  const a = createDnsServer('https')
  const b = createDnsServer('https')
  a.tls.enabled = true
  a.headers.Host = 'example.com'
  assert.equal(b.tls.enabled, undefined)
  assert.equal(b.headers.Host, undefined)
  const h1 = createDnsServer('hosts')
  const h2 = createDnsServer('hosts')
  h1.path.push('/custom/hosts')
  assert.deepEqual(h2.path, ['/etc/hosts'])
})
