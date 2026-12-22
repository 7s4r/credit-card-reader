/** @param {string} dol */
export declare function parseDol(dol: string): {
    tag: string;
    length: number;
}[];
/** @param {string | null} [pdol] */
export declare function buildPdolData(pdol?: string | null): string;
/** @param {string} afl */
export declare function parseAfl(afl: string): {
    sfi: number;
    recordStart: number;
    recordEnd: number;
}[];
/**
 * @param {string} data
 * @returns {{ number: string | null, expiry: string | null }}
 */
export declare function extractCardData(data: string): {
    number: string | null;
    expiry: string | null;
};
export type CardData = {
    /**
     * Name of the selected application, such as Visa
     */
    application: string;
    /**
     * Card number
     */
    number: string | null;
    /**
     * Expiry date as YYMMDD, or YYMM when read from Track 2
     */
    expiry: string | null;
    /**
     * Whether the card number passes the Luhn check
     */
    isValid: boolean;
};
/**
 * @typedef {object} CardData
 * @property {string} application Name of the selected application, such as Visa
 * @property {string | null} number Card number
 * @property {string | null} expiry Expiry date as YYMMDD, or YYMM when read from Track 2
 * @property {boolean} isValid Whether the card number passes the Luhn check
 */
/**
 * Select the first known application of the card and read its number and expiry date.
 * Returns null when the card has no known application.
 * @param {import('./Card.js').default} card
 * @returns {Promise<CardData | null>}
 */
export declare function readCardData(card: import('./Card.js').default): Promise<CardData | null>;
