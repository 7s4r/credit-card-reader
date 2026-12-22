import hexUtil from './utils/hexUtil.js'

/*
CASE    COMMAND     RESPONSE
1       NO DATA     NO DATA
2       DATA        NO DATA
3       NO DATA     DATA
4       DATA        DATA
*/

class ApduCommand {
  /**
   * @param {{ bytes: number[] } | {
   *   bytes?: undefined, cla: number, ins: number, p1: number, p2: number, data?: number[], le?: number,
   * }} obj
   */
  constructor(obj) {
    /** @type {number[]} */
    this.bytes = []

    if (obj.bytes) {
      this.bytes = obj.bytes  
    } else {
      const { cla, ins, p1, p2, data, le = 0 } = obj

      this.bytes = [cla, ins, p1, p2]

      if (data) {
        this.bytes.push(data.length, ...data)
      }

      this.bytes.push(le)
    }
  }

  toString() {
    return hexUtil.toHexString(this.bytes)
  }

  toByteArray() {
    return this.bytes
  }

  toBuffer() {
    return Buffer.from(this.bytes)
  }

  /** @param {number} le */
  setLe(le) {
    this.bytes.pop()
    this.bytes.push(le)
  }
}

export default ApduCommand
