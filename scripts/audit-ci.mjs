// CI gate for `npm audit`: fail on high/critical advisories, except ones listed in
// audit-allowlist.json (advisories with no patched release that only affect build tooling).
// An allowlist entry fails the gate once its package publishes a version above `maxAffected`,
// so it gets removed as soon as a fix exists.
// SPDX-License-Identifier: GPL-3.0-only
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const LEVELS = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 }

const PACKAGE_NAME_RE = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/
const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*)?$/

export function validatePackageName(name) {
  if (typeof name !== 'string' || !PACKAGE_NAME_RE.test(name)) {
    throw new Error(`invalid package name in audit-allowlist.json: ${String(name)}`)
  }
  return name
}

export function parseSemver(version) {
  const trimmed = String(version ?? '').trim()
  const match = SEMVER_RE.exec(trimmed)
  if (!match) {
    throw new Error(`invalid SemVer version: ${trimmed}`)
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  }
}

export function compareSemver(a, b) {
  const va = parseSemver(a)
  const vb = parseSemver(b)
  for (const field of ['major', 'minor', 'patch']) {
    if (va[field] !== vb[field]) {
      return va[field] > vb[field] ? 1 : -1
    }
  }
  const pa = va.prerelease
  const pb = vb.prerelease
  if (pa.length === 0 && pb.length === 0) {
    return 0
  }
  if (pa.length === 0) {
    return 1
  }
  if (pb.length === 0) {
    return -1
  }
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    if (i >= pa.length) {
      return -1
    }
    if (i >= pb.length) {
      return 1
    }
    const ia = pa[i]
    const ib = pb[i]
    if (ia === ib) {
      continue
    }
    const aNum = /^\d+$/.test(ia)
    const bNum = /^\d+$/.test(ib)
    if (aNum && bNum) {
      return Number(ia) > Number(ib) ? 1 : -1
    }
    if (aNum !== bNum) {
      return aNum ? -1 : 1
    }
    return ia > ib ? 1 : -1
  }
  return 0
}

export function parseAuditReport(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new Error('npm audit produced no JSON output')
  }
  let report
  try {
    report = JSON.parse(raw)
  } catch (err) {
    throw new Error(`npm audit returned invalid JSON: ${err.message}`, { cause: err })
  }
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    throw new Error('npm audit returned unexpected payload')
  }
  if (report.error) {
    if (typeof report.error === 'string') {
      throw new Error(`npm audit failed (${report.error})`)
    }
    const code = report.error.code
      ? `${report.error.code}: `
      : report.statusCode
        ? `HTTP ${report.statusCode}: `
        : ''
    const summary =
      report.error.summary ||
      report.error.message ||
      report.error.detail ||
      report.message ||
      'unknown audit endpoint error'
    throw new Error(`npm audit failed (${code}${summary})`)
  }
  if (
    !report.vulnerabilities ||
    typeof report.vulnerabilities !== 'object' ||
    Array.isArray(report.vulnerabilities)
  ) {
    throw new Error('npm audit JSON is missing vulnerabilities map')
  }
  return report
}

const ghsa = (url) => (typeof url === 'string' ? url.split('/').pop() : '')

export function evaluateAudit({ report, allow, auditLevel = 'high', getLatestVersion }) {
  if (!Object.hasOwn(LEVELS, auditLevel)) {
    throw new Error(`invalid AUDIT_LEVEL: ${auditLevel}`)
  }
  const threshold = LEVELS[auditLevel]
  const vulns = report.vulnerabilities

  const leaves = new Map()
  for (const v of Object.values(vulns)) {
    if (!Array.isArray(v?.via)) {
      continue
    }
    for (const via of v.via) {
      if (via && typeof via === 'object') {
        const id = ghsa(via.url) || String(via.source ?? via.title ?? via.name ?? '')
        if (id) {
          leaves.set(id, via)
        }
      }
    }
  }

  const failures = []
  const allowed = []
  for (const [id, adv] of leaves) {
    const severityRank = Object.hasOwn(LEVELS, adv.severity)
      ? LEVELS[adv.severity]
      : LEVELS.critical
    if (severityRank < threshold) {
      continue
    }
    const entry = allow.find((a) => a.id === id)
    if (entry) {
      allowed.push(`${id} ${adv.name} (${entry.reason})`)
    } else {
      failures.push(`${id} ${adv.severity} ${adv.name} ${adv.range}: ${adv.title}`)
    }
  }

  for (const entry of allow) {
    const pkg = validatePackageName(entry.package)
    const latest = String(getLatestVersion(pkg) ?? '').trim()
    const cmp = compareSemver(latest, entry.maxAffected)
    if (cmp > 0) {
      failures.push(
        `${entry.id}: ${pkg}@${latest} is newer than ${entry.maxAffected}; upgrade and drop the allowlist entry`,
      )
    }
  }

  return {
    allowed,
    failures,
    packageCount: Object.keys(vulns).length,
  }
}

function runNpm(args) {
  const npmExecPath = process.env.npm_execpath
  if (npmExecPath && existsSync(npmExecPath)) {
    return execFileSync(process.execPath, [npmExecPath, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    })
  }
  const bundledNpmCli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')
  if (existsSync(bundledNpmCli)) {
    return execFileSync(process.execPath, [bundledNpmCli, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    })
  }
  return execFileSync('npm', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

function main() {
  const allow = JSON.parse(
    readFileSync(new URL('../audit-allowlist.json', import.meta.url), 'utf8'),
  )
  const auditLevel = process.env.AUDIT_LEVEL || 'high'

  let raw
  try {
    raw = runNpm(['audit', '--json'])
  } catch (e) {
    raw = typeof e?.stdout === 'string' ? e.stdout : ''
    if (!raw.trim()) {
      console.error(`npm audit gate failed: ${e?.message || 'unable to run npm audit'}`)
      process.exit(1)
    }
  }

  let report
  try {
    report = parseAuditReport(raw)
  } catch (err) {
    console.error(`npm audit gate failed: ${err.message}`)
    process.exit(1)
  }

  let result
  try {
    result = evaluateAudit({
      report,
      allow,
      auditLevel,
      getLatestVersion: (pkg) => runNpm(['view', '--', pkg, 'version']).trim(),
    })
  } catch (err) {
    console.error(`npm audit gate failed: ${err.message}`)
    process.exit(1)
  }

  for (const a of result.allowed) {
    console.log('allowed:', a)
  }
  if (result.failures.length) {
    console.error('npm audit gate failed:\n  ' + result.failures.join('\n  '))
    process.exit(1)
  }
  console.log(
    `npm audit gate passed (${result.packageCount} packages flagged, none above threshold outside the allowlist).`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}
