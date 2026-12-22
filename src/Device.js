import { EventEmitter } from 'node:events'
import pcsclite from 'pcsclite'
import Card from './Card.js'

/**
 * The parts of a pcsclite reader used here, as pcsclite does not export its types
 * @typedef {import('./Card.js').Transmitter & EventEmitter & {
 *   name: string,
 *   state: number,
 *   SCARD_SHARE_SHARED: number,
 *   SCARD_LEAVE_CARD: number,
 *   SCARD_STATE_EMPTY: number,
 *   SCARD_STATE_PRESENT: number,
 *   connect: (
 *     options: { share_mode?: number, protocol?: number }, callback: (err: any, protocol: number) => void
 *   ) => void,
 *   disconnect: (disposition: number, callback: (err: any) => void) => void,
 *   close: () => void,
 * }} CardReader
 */
/** @typedef {{ atr?: Buffer, state: number }} Status */
/** @typedef {(changes: number, reader: CardReader, status: Status) => boolean} StatusCheck */

/**
 * @typedef {object} DeviceOptions
 * @property {number} [shareMode] Defaults to SCARD_SHARE_SHARED
 * @property {number} [disposition] Defaults to SCARD_LEAVE_CARD
 * @property {boolean} [autoConnect] Connect to the card when it is inserted. Defaults to true
 * @property {boolean} [autoDisconnect] Disconnect the card when it is removed. Defaults to true
 * @property {StatusCheck} [isCardInserted]
 * @property {StatusCheck} [isCardRemoved]
 */

/**
 * @typedef {object} DeviceEvents
 * @property {[]} reader-detected
 * @property {[Status]} status
 * @property {[Status]} card-inserted
 * @property {[{ device: Device, protocol: number, card: Card }]} card-connected
 * @property {[Status | { name: string, card: Card | null }]} card-removed
 * @property {[any]} error
 */

/** @extends {EventEmitter<DeviceEvents>} */
class Device extends EventEmitter
{
    /** @type {CardReader} */
    reader
    /** @type {string} */
    name
    /** @type {number | undefined} */
    shareMode
    /** @type {number | undefined} */
    disposition

    /** @param {DeviceOptions} [options] */
    constructor(options = {}) {
      super()
      /** @type {EventEmitter & { close: () => void }} */
      this.pcsc = pcsclite()
      /** @type {Set<CardReader>} */
      this.readers = new Set()
      this.closing = false
      /** @type {Card | null} */
      this.card = null
      /** @type {Status | null} */
      this.status = null

      this.pcsc.on('reader', (/** @type {CardReader} */ reader) => {
        this.readers.add(reader)
        this.useReader(reader)
        this.shareMode = options.shareMode || reader.SCARD_SHARE_SHARED
        this.disposition = options.disposition || reader.SCARD_LEAVE_CARD
        const autoConnect = options.autoConnect ?? true
        const autoDisconnect = options.autoDisconnect ?? true
        const isCardInserted = options.isCardInserted || this.defaultIsCardInserted
        const isCardRemoved = options.isCardRemoved || this.defaultIsCardRemoved

        this.emit('reader-detected')
        console.info('Reader detected: ', reader.name)

        reader.on('status', (/** @type {Status} */ status) => {
          const changes = reader.state ^ status.state

          if (reader === this.reader) {
            this.status = status
          }

          if (changes) {
            this.emit('status', status)
            console.info('Status: ', status)

            if (isCardRemoved(changes, reader, status)) {
              this.emit('card-removed', status)
              console.info('Card removed')

              autoDisconnect && reader === this.reader && this.cardRemoved()
            } else if (isCardInserted(changes, reader, status)) {
              // With several readers, use the one that has the card
              this.useReader(reader)
              this.status = status
              this.emit('card-inserted', status)
              console.info('Card inserted')

              autoConnect && this.cardInserted()
            }
          }
        })

        reader.on('error', (error) => {
          console.error('[READER ERROR]: ', error.message)
        })

        reader.on('end', () => {
          this.readers.delete(reader)
          console.info('Reader ended')
        })
      })
      
      this.pcsc.on('error', error => {
        // Closing cancels the pending status request, which is reported as an error
        if (this.closing) {
          return
        }

        this.emit('error', { error })
        console.error('[PCSC ERROR]: ', error.message)
      })
    }

    /** @param {CardReader} reader */
    useReader(reader) {
      this.reader = reader
      this.name = reader.name
    }

    cardInserted() {
      this.connect({ share_mode: this.shareMode }).then((event) => {
        this.emit('card-connected', event)
        console.info('Card connected')
      }).catch((error) => this.emit('error', error))
    }

    cardRemoved() {
      this.disconnect(this.disposition).then(event => {
        this.emit('card-removed', event)
        console.info('Card removed')
      }).catch((error) => this.emit('error', error))
    }

    /** @type {StatusCheck} */
    defaultIsCardRemoved(changes, reader, status) {
      return !!(changes & reader.SCARD_STATE_EMPTY) && !!(status.state & reader.SCARD_STATE_EMPTY)
    }

    /** @type {StatusCheck} */
    defaultIsCardInserted(changes, reader, status) {
      return !!(changes & reader.SCARD_STATE_PRESENT) && !!(status.state & reader.SCARD_STATE_PRESENT)
    }

    /**
     * @param {Buffer} data
     * @param {number} resLen
     * @param {number} protocol
     * @param {(err: any, response: Buffer) => void} [callback] Returns a promise when omitted
     * @returns {Promise<Buffer> | void}
     */
    transmit(data, resLen, protocol, callback) {
      if (callback) {
        return this.reader.transmit(data, resLen, protocol, callback)
      }

      return new Promise((ok, nok) => this.reader.transmit(data, resLen, protocol, (e, r) => e ? nok(e) : ok(r)))
    }

    /**
     * @param {{ share_mode?: number, protocol?: number }} [options]
     * @returns {Promise<{ device: Device, protocol: number, card: Card }>}
     */
    connect(options = {}) {
      return new Promise((ok, nok) => {
        /** @type {(error: any, protocol: number) => void} */
        const callback = (error, protocol) => {
          if (error) {
            return nok(error)
          }

          const card = new Card(this, this.getStatus()?.atr || Buffer.alloc(0), protocol)

          this.setCard(card)
          ok({ device: this, protocol, card })
        }

        this.reader.connect(options, callback)
      })
    }

    /**
     * @param {number} [disposition]
     * @returns {Promise<{ name: string, card: Card | null }>}
     */
    disconnect(disposition = this.reader.SCARD_LEAVE_CARD) {
      return new Promise((ok, nok) => {
        const card = this.getCard()
        /** @type {(error: any) => void} */
        const callback = (error) => {
          if (error) {
            return nok(error)
          }

          this.setCard(null)
          ok({ name: this.name, card })
        }

        this.reader.disconnect(disposition, callback)
      })
    }

    getStatus() {
      return this.status
    }

    /** @param {Card | null} card */
    setCard(card) {
      this.card = card instanceof Card ? card : null
    }

    getCard() {
      return this.card
    }

    getName() {
      return this.name
    }

    toString() {
      return `Device(name:'${this.getName()}')`
    }

    /**
     * Call a method of the connected card. Returns false when there is no card.
     * @param {'selectFile' | 'getProcessingOptions' | 'getResponse' | 'readRecord' | 'getData' | 'getIssuer'
     *   | 'emitCommand' | 'parseCardResponse'} command
     * @param {...any} args
     * @returns {Promise<any>}
     */
    async execute(command, ...args) {
      if (this.card && command) {
        return /** @type {any} */ (this.card)[command](...args)
      }

      return false
    }

    close() {
      this.closing = true
      this.readers.forEach((reader) => reader.close())
      this.pcsc.close()
    }
}

export default Device
