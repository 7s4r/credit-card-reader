declare class ApduResponse {
    buffer: string | Buffer<ArrayBufferLike>;
    data: string;
    /** @param {Buffer | string} buffer Response bytes, or their hex string */
    constructor(buffer: Buffer | string);
    /** Human readable meaning of the status code */
    meaning(): string;
    /** Hex string of the response, without its status code */
    getDataOnly(): string;
    getStatusCode(): string;
    isOk(): boolean;
    hasMoreBytesAvailable(): boolean;
    numberOfBytesAvailable(): number;
    isWrongLength(): boolean;
    correctLength(): number;
    toString(): string;
}
export default ApduResponse;
