import { EventEmitter } from 'node:events';
import ApduResponse from './ApduResponse.js';
import ApduCommand from './ApduCommand.js';
export type Command = number[] | string | Buffer | ApduCommand;
export type Transmitter = {
    transmit: (data: Buffer, resLen: number, protocol: number, callback: (err: any, response: Buffer) => void) => any;
};
export type CardEvents = {
    "command-emitted": [{
        card: Card;
        command: Command;
    }];
    "response-received": [{
        card: Card;
        command: Command;
        response: ApduResponse;
    }];
    "application-selected": [{
        application: string | number[];
    }];
};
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
declare class Card extends EventEmitter<CardEvents> {
    device: Transmitter;
    protocol: number;
    atr: string;
    /**
     * @param {Transmitter} device
     * @param {Buffer} atr
     * @param {number} protocol
     */
    constructor(device: Transmitter, atr: Buffer, protocol: number);
    getAtr(): string;
    toString(): string;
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
    emitCommand(apduCommand: Command): Promise<Buffer>;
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
    emitCommand(apduCommand: Command, callback: (err: any, response?: Buffer) => void): void;
    /**
     * Send a command, and fetch the rest of the response when the card asks to.
     * @param {ApduCommand} apduCommand
     * @returns {Promise<ApduResponse>}
     */
    parseCardResponse(apduCommand: ApduCommand): Promise<ApduResponse>;
    /**
     * @param {string | number[]} bytes File or application identifier, as a hex string or bytes
     * @param {number} [p1]
     * @param {number} [p2]
     */
    selectFile(bytes: string | number[], p1?: number, p2?: number): Promise<ApduResponse>;
    /** @param {string} [pdolData] Hex string of the values requested by the card in its PDOL */
    getProcessingOptions(pdolData?: string): Promise<ApduResponse>;
    /** @param {number} length */
    getResponse(length: number): Promise<ApduResponse>;
    /**
     * @param {number} record Record number
     * @param {number} sfi P2 parameter: (SFI << 3) | 4
     */
    readRecord(record: number, sfi: number): Promise<ApduResponse>;
    /**
     * @param {number} p1
     * @param {number} p2
     */
    getData(p1: number, p2: number): Promise<ApduResponse>;
    /**
     * Look up the card issuer. Only the BIN (first 8 digits) is sent, never the full card number.
     * @param {string} number Card number
     * @param {string} [url] binlist compatible API. Returns null when it is not set.
     * @returns {Promise<any>}
     */
    getIssuer(number: string, url?: string): Promise<any>;
}
export default Card;
