declare const hexUtil: {
    /** @param {string | Iterable<number>} hexStr */
    toByteArray: (hexStr: string | Iterable<number>) => number[];
    /** @param {number[] | Uint8Array} byteArray */
    toHexString: (byteArray: number[] | Uint8Array) => string;
    /** @param {string} str */
    toHex: (str: string) => string;
    /** @param {string} string */
    stringToUTF8Bytes: (string: string) => Uint8Array<ArrayBuffer>;
    /** @param {Iterable<number>} bytes */
    bytesToHex: (bytes: Iterable<number>) => string;
};
export default hexUtil;
