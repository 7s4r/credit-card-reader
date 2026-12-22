declare const cla: {
    EMV: number;
    GSM: number;
    VITALE: number;
};
declare const instructions: {
    APPEND_RECORD: number;
    ENVELOPE: number;
    ERASE_BINARY: number;
    EXTERNAL_AUTHENTICATE: number;
    GET_CHALLENGE: number;
    GET_DATA: number;
    GET_RESPONSE: number;
    INTERNAL_AUTHENTICATE: number;
    MANAGE_CHANNEL: number;
    PUT_DATA: number;
    READ_BINARY: number;
    READ_RECORD: number;
    SELECT_FILE: number;
    GET_PROCESSING_OPTIONS: number;
    UPDATE_BINARY: number;
    UPDATE_RECORD: number;
    VERIFY: number;
    WRITE_BINARY: number;
    WRITE_RECORD: number;
};
declare const aidList: {
    name: string;
    value: string;
}[];
/** @type {Record<string, string>} Status code patterns and their meaning */
declare const statusCodes: Record<string, string>;
/** @type {Record<string, string>} */
declare const emvTags: Record<string, string>;
export { cla, instructions, aidList, statusCodes, emvTags, };
