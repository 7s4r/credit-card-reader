declare class ApduCommand {
    /** @type {number[]} */
    bytes: number[];
    /**
     * @param {{ bytes: number[] } | {
     *   bytes?: undefined, cla: number, ins: number, p1: number, p2: number, data?: number[], le?: number,
     * }} obj
     */
    constructor(obj: {
        bytes: number[];
    } | {
        bytes?: undefined;
        cla: number;
        ins: number;
        p1: number;
        p2: number;
        data?: number[];
        le?: number;
    });
    toString(): string;
    toByteArray(): number[];
    toBuffer(): Buffer<ArrayBuffer>;
    /** @param {number} le */
    setLe(le: number): void;
}
export default ApduCommand;
