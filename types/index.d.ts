/** @typedef {import('./emv.js').CardData} CardData */
/** @typedef {import('./Device.js').DeviceOptions} DeviceOptions */
export type CardData = import('./emv.js').CardData;
export type DeviceOptions = import('./Device.js').DeviceOptions;
export { default as Device } from './Device.js';
export { default as Card } from './Card.js';
export { default as ApduCommand } from './ApduCommand.js';
export { default as ApduResponse } from './ApduResponse.js';
export { default as hexUtil } from './utils/hexUtil.js';
export { readCardData } from './emv.js';
export * from './codes.js';
