import { EventEmitter } from 'node:events'
import ApduResponse from './ApduResponse.js'
import ApduCommand from './ApduCommand.js'
import hexUtil from './utils/hexUtil.js'
import { instructions } from './codes.js'

/** @typedef {number[] | string | Buffer | ApduCommand} Command */

/**
 * What a card needs to exchange data: a pcsclite reader or a Device
 * @typedef {object} Transmitter
 * @property {(
 *   data: Buffer, resLen: number, protocol: number, callback: (err: any, response: Buffer) => void
 * ) => any} transmit
 */

/**
 * @typedef {object} CardEvents
 * @property {[{ card: Card, command: Command }]} command-emitted
 * @property {[{ card: Card, command: Command, response: ApduResponse }]} response-received
 * @property {[{ application: string | number[] }]} application-selected
 */

/** @extends {EventEmitter<CardEvents>} */
class Card extends EventEmitter
{
    /**
     * @param {Transmitter} device
     * @param {Buffer} atr
     * @param {number} protocol
     */
    constructor(device, atr, protocol) {
      super()
      this.device = device
      this.protocol = protocol
      this.atr = atr.toString('hex')
    }

    getAtr() {
      return this.atr
    }

    toString() {
      return `Card(atr:'${this.atr}')`
    }

    /**
     * Send a command and get the raw response, status code included.
     * @overload
     * @param {Command} apduCommand
     * @returns {Promise<Buffer>}
     */
    /**
     * @overload
     * @param {Command} apduCommand
     * @param {(err: any, response?: Buffer) => void} callback
     * @returns {void}
     */
    /**
     * @param {Command} apduCommand
     * @param {(err: any, response?: Buffer) => void} [callback]
     * @returns {Promise<Buffer> | void}
     */
    emitCommand(apduCommand, callback) {
      let buffer

      if (Array.isArray(apduCommand)) {
        buffer = Buffer.from(apduCommand)
      } else if (typeof apduCommand === 'string') {
        buffer = Buffer.from(hexUtil.toByteArray(apduCommand))
      } else if (Buffer.isBuffer(apduCommand)) {
        buffer = apduCommand
      } else {
        buffer = apduCommand.toBuffer()
      }

      const protocol = this.protocol

      this.emit('command-emitted', {card: this, command: apduCommand})

      if (callback) {
        this.device.transmit(buffer, 0x102, protocol, (err, response) => {
          if (err) {
            callback(err)

            return
          }

          this.emit('response-received', {
            card: this,
            command: apduCommand,
            response: new ApduResponse(response),
          })
          callback(err, response)
        })
      } else {
        return new Promise((resolve, reject) => {
          this.device.transmit(buffer, 0x102, protocol, (err, response) => {
            if (err) {
              reject(err)
            } else {
              this.emit('response-received', {
                card: this,
                command: apduCommand,
                response: new ApduResponse(response),
              })
              resolve(response)
            }
          })
        })
      }
    }

    /**
     * Send a command, and fetch the rest of the response when the card asks to.
     * @param {ApduCommand} apduCommand
     * @returns {Promise<ApduResponse>}
     */
    parseCardResponse(apduCommand) {
      return this.emitCommand(apduCommand).then(resp => {
        const response = new ApduResponse(resp)

        if (response.hasMoreBytesAvailable()) {
          return this.getResponse(response.numberOfBytesAvailable()).then(rest => {
            return new ApduResponse(response.getDataOnly() + rest.toString())
          })
        } else if (response.isWrongLength()) {
          apduCommand.setLe(response.correctLength())

          return this.emitCommand(apduCommand).then(res => {
            const resp = new ApduResponse(res)
            
            return new ApduResponse(response.getDataOnly() + resp.toString())
          })
        }

        return response
      })
    }

    /**
     * @param {string | number[]} bytes File or application identifier, as a hex string or bytes
     * @param {number} [p1]
     * @param {number} [p2]
     */
    selectFile(bytes, p1 = 0x04, p2 = 0x00) {
      const apduCommand = new ApduCommand({
        cla: 0x00,
        ins: instructions.SELECT_FILE,
        p1,
        p2,
        data: hexUtil.toByteArray(bytes),
      })

      return this.parseCardResponse(apduCommand).then(response => {
        if (response.isOk()) {
          const application = bytes
          
          this.emit('application-selected', { application })
        }

        return response
      })
    }

    /** @param {string} [pdolData] Hex string of the values requested by the card in its PDOL */
    getProcessingOptions(pdolData = '') {
      const length = (pdolData.length / 2).toString(16).padStart(2, '0')

      return this.parseCardResponse(new ApduCommand({
        cla: 0x80,
        ins: instructions.GET_PROCESSING_OPTIONS,
        p1: 0x00,
        p2: 0x00,
        data: hexUtil.toByteArray(`83${length}${pdolData}`),
      }))
    }

    /** @param {number} length */
    getResponse(length) {
      return this.parseCardResponse(new ApduCommand({
        cla: 0x00,
        ins: instructions.GET_RESPONSE,
        p1: 0x00,
        p2: 0x00,
        le: length,
      }))
    }

    /**
     * @param {number} record Record number
     * @param {number} sfi P2 parameter: (SFI << 3) | 4
     */
    readRecord(record, sfi) {
      return this.parseCardResponse(new ApduCommand({
        cla: 0x00,
        ins: instructions.READ_RECORD,
        p1: record,
        p2: sfi,
      }))
    }

    /**
     * @param {number} p1
     * @param {number} p2
     */
    getData(p1, p2) {
      return this.parseCardResponse(new ApduCommand({
        cla: 0x00,
        ins: instructions.GET_DATA,
        p1: p1,
        p2: p2,
      }))
    }

    /**
     * Look up the card issuer. Only the BIN (first 8 digits) is sent, never the full card number.
     * @param {string} number Card number
     * @param {string} [url] binlist compatible API. Returns null when it is not set.
     * @returns {Promise<any>}
     */
    async getIssuer(number, url = process.env.BIN_LIST_API_URL) {
      if (!url) {
        return null
      }

      const res = await fetch(`${url}/${number.substring(0, 8)}`)

      return res.ok ? res.json() : null
    }
}

export default Card
