const seq = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

const byteToHex = Array.from({ length: 256 }, (_, i) => (i + 0x100).toString(16).slice(1))

/**
 * Cryptographically strong random identifier and secret generators built on `crypto.getRandomValues`.
 */
export const RandomUtil = {
  /** Returns a uniformly distributed safe integer in `[min, max]` inclusive. */
  randomIntRange(min: number, max: number): number {
    if (!Number.isSafeInteger(min)) {
      return this.randomIntRange(Number.MIN_SAFE_INTEGER, max)
    }
    if (!Number.isSafeInteger(max)) {
      return this.randomIntRange(min, Number.MAX_SAFE_INTEGER)
    }
    if (max < min) {
      return this.randomIntRange(max, min)
    }
    const array = new Uint32Array(2)
    globalThis.crypto.getRandomValues(array)
    const highbits = array[0]
    const lowbits = array[1] >>> 11
    const random = (highbits * 2 ** 21 + lowbits) / (Number.MAX_SAFE_INTEGER + 1)
    return Math.floor(random * (max - min + 1) + min)
  },

  /** Returns a random integer in `[0, n]` inclusive. */
  randomInt(n: number): number {
    return this.randomIntRange(0, n)
  },

  /** Generates a random alphanumeric string (`[0-9a-zA-Z]`) of length `count`. */
  randomSeq(count: number): string {
    if (count <= 0) {
      return ''
    }
    let str = ''
    for (let i = 0; i < count; ++i) {
      str += seq[this.randomInt(61)]
    }
    return str
  },

  /** Generates a random lowercase alphanumeric string (`[0-9a-z]`) of length `count`. */
  randomLowerAndNum(count: number): string {
    if (count <= 0) {
      return ''
    }
    let str = ''
    for (let i = 0; i < count; ++i) {
      str += seq[this.randomInt(35)]
    }
    return str
  },

  /** Generates an RFC 4122 version 4 UUID string. */
  randomUUID(): string {
    const rng = new Uint8Array(16)
    globalThis.crypto.getRandomValues(rng)
    rng[6] = (rng[6] & 0x0f) | 0x40
    rng[8] = (rng[8] & 0x3f) | 0x80
    return (
      byteToHex[rng[0]] +
      byteToHex[rng[1]] +
      byteToHex[rng[2]] +
      byteToHex[rng[3]] +
      '-' +
      byteToHex[rng[4]] +
      byteToHex[rng[5]] +
      '-' +
      byteToHex[rng[6]] +
      byteToHex[rng[7]] +
      '-' +
      byteToHex[rng[8]] +
      byteToHex[rng[9]] +
      '-' +
      byteToHex[rng[10]] +
      byteToHex[rng[11]] +
      byteToHex[rng[12]] +
      byteToHex[rng[13]] +
      byteToHex[rng[14]] +
      byteToHex[rng[15]]
    )
  },

  /** Generates a base64-encoded random Shadowsocks password from `n` random bytes. */
  randomShadowsocksPassword(n: number): string {
    if (n <= 0) {
      return ''
    }
    const array = new Uint8Array(n)
    globalThis.crypto.getRandomValues(array)
    let binary = ''
    for (let i = 0; i < array.length; i++) {
      binary += String.fromCharCode(array[i])
    }
    return btoa(binary)
  },

  /**
   * Generates a 24-element Reality `short_id` list, preserving `shortIds[0] === ''`
   * for sing-box Reality empty short_id compatibility.
   */
  randomShortId(): string[] {
    // Preserve shortIds[0] === '' for sing-box Reality empty short_id compatibility.
    const shortIds = new Array<string>(24).fill('')
    for (let ii = 1; ii < 24; ii++) {
      const byteLen = this.randomInt(7) + 1
      for (let jj = 0; jj < byteLen; jj++) {
        shortIds[ii] += byteToHex[this.randomInt(255)]
      }
    }
    return shortIds
  },
}
