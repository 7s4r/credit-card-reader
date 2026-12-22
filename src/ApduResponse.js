import { statusCodes } from './codes.js'

class ApduResponse {
  /** @param {Buffer | string} buffer Response bytes, or their hex string */
  constructor(buffer) {
      this.buffer = buffer
      this.data = buffer.toString('hex')
  }

  /** Human readable meaning of the status code */
  meaning() {
    const statusCode = this.getStatusCode()

    for (let prop in statusCodes) {
      if (Object.hasOwn(statusCodes, prop)) {
        let result = statusCodes[prop]

        if (statusCode.match(prop)) {
            return result
        }
      }
    }

    return 'Unknown'
  }

  /** Hex string of the response, without its status code */
  getDataOnly() {
    return this.data.substr(0, this.data.length-4)
  }

  getStatusCode() {
    return this.data.substr(-4)
  }

  isOk() {
    return this.getStatusCode() === '9000'
  }

  hasMoreBytesAvailable() {
    return this.data.substr(-4, 2) === '61'
  }

  numberOfBytesAvailable() {
    let hexLength = this.data.substr(-2, 2)

    return parseInt(hexLength, 16)
  }

  isWrongLength() {
    return this.data.substr(-4, 2) === '6c'
  }

  correctLength() {
    let hexLength = this.data.substr(-2, 2)
    
    return parseInt(hexLength, 16)
  }

  toString() {
    return this.data
  }
}

export default ApduResponse
