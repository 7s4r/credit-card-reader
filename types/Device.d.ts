import { EventEmitter } from 'node:events';
import Card from './Card.js';
export type CardReader = import('./Card.js').Transmitter & EventEmitter & {
    name: string;
    state: number;
    SCARD_SHARE_SHARED: number;
    SCARD_LEAVE_CARD: number;
    SCARD_STATE_EMPTY: number;
    SCARD_STATE_PRESENT: number;
    connect: (options: {
        share_mode?: number;
        protocol?: number;
    }, callback: (err: any, protocol: number) => void) => void;
    disconnect: (disposition: number, callback: (err: any) => void) => void;
    close: () => void;
};
export type Status = {
    atr?: Buffer;
    state: number;
};
export type StatusCheck = (changes: number, reader: CardReader, status: Status) => boolean;
export type DeviceOptions = {
    /**
     * Defaults to SCARD_SHARE_SHARED
     */
    shareMode?: number;
    /**
     * Defaults to SCARD_LEAVE_CARD
     */
    disposition?: number;
    /**
     * Connect to the card when it is inserted. Defaults to true
     */
    autoConnect?: boolean;
    /**
     * Disconnect the card when it is removed. Defaults to true
     */
    autoDisconnect?: boolean;
    isCardInserted?: StatusCheck;
    isCardRemoved?: StatusCheck;
};
export type DeviceEvents = {
    "reader-detected": [];
    status: [Status];
    "card-inserted": [Status];
    "card-connected": [{
        device: Device;
        protocol: number;
        card: Card;
    }];
    "card-removed": [Status | {
        name: string;
        card: Card | null;
    }];
    error: [any];
};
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
declare class Device extends EventEmitter<DeviceEvents> {
    /** @type {EventEmitter & { close: () => void }} */
    pcsc: EventEmitter & {
        close: () => void;
    };
    /** @type {Set<CardReader>} */
    readers: Set<CardReader>;
    closing: boolean;
    /** @type {Card | null} */
    card: Card | null;
    /** @type {Status | null} */
    status: Status | null;
    /** @type {CardReader} */
    reader: CardReader;
    /** @type {string} */
    name: string;
    /** @type {number | undefined} */
    shareMode: number | undefined;
    /** @type {number | undefined} */
    disposition: number | undefined;
    /** @param {DeviceOptions} [options] */
    constructor(options?: DeviceOptions);
    /** @param {CardReader} reader */
    useReader(reader: CardReader): void;
    cardInserted(): void;
    cardRemoved(): void;
    /** @type {StatusCheck} */
    defaultIsCardRemoved(changes: number, reader: CardReader, status: Status): boolean;
    /** @type {StatusCheck} */
    defaultIsCardInserted(changes: number, reader: CardReader, status: Status): boolean;
    /**
     * @param {Buffer} data
     * @param {number} resLen
     * @param {number} protocol
     * @param {(err: any, response: Buffer) => void} [callback] Returns a promise when omitted
     * @returns {Promise<Buffer> | void}
     */
    transmit(data: Buffer, resLen: number, protocol: number, callback?: (err: any, response: Buffer) => void): Promise<Buffer> | void;
    /**
     * @param {{ share_mode?: number, protocol?: number }} [options]
     * @returns {Promise<{ device: Device, protocol: number, card: Card }>}
     */
    connect(options?: {
        share_mode?: number;
        protocol?: number;
    }): Promise<{
        device: Device;
        protocol: number;
        card: Card;
    }>;
    /**
     * @param {number} [disposition]
     * @returns {Promise<{ name: string, card: Card | null }>}
     */
    disconnect(disposition?: number): Promise<{
        name: string;
        card: Card | null;
    }>;
    getStatus(): Status | null;
    /** @param {Card | null} card */
    setCard(card: Card | null): void;
    getCard(): Card | null;
    getName(): string;
    toString(): string;
    /**
     * Call a method of the connected card. Returns false when there is no card.
     * @param {'selectFile' | 'getProcessingOptions' | 'getResponse' | 'readRecord' | 'getData' | 'getIssuer'
     *   | 'emitCommand' | 'parseCardResponse'} command
     * @param {...any} args
     * @returns {Promise<any>}
     */
    execute(command: 'selectFile' | 'getProcessingOptions' | 'getResponse' | 'readRecord' | 'getData' | 'getIssuer' | 'emitCommand' | 'parseCardResponse', ...args: any[]): Promise<any>;
    close(): void;
}
export default Device;
