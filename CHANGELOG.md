# Changelog

## 0.2.1

- The package is now released under the MIT license.

## 0.2.0

- TypeScript types are included, generated from JSDoc comments.
- `nfc-pcsc` is removed: `src/nfc.js` now uses `pcsclite` like the rest of the package, so only one
  native module has to be compiled for PC/SC.
- With several readers, or a combined chip and NFC reader, `Device` uses the one that has the card, and
  everything is closed at the end.
- `device.close()` no longer emits an error.
- `device.disconnect()` leaves the card as is by default, instead of passing an undefined disposition.
- The package is tested every week on the latest Node.js versions.

## 0.1.0

### Breaking changes

- Node.js 22 (>= 22.21) or >= 24.10 is required.
- The package entry point now exports `Device`, `Card`, `ApduCommand`, `ApduResponse`, `hexUtil`,
  `readCardData` and the EMV code tables. It used to run a demo and export nothing.
- `Card` methods reject on transmission errors instead of logging them and resolving to `undefined`.
- `card.getProcessingOptions()` takes the PDOL data as a hex string.
- `Card` no longer loads `.env` nor logs the commands exchanged with the card. Use the
  `command-emitted` and `response-received` events instead.

### Fixes

- Commands sent through `Device` never completed.
- `src/nfc.js` read a record without selecting an application (`6d00` response, #9).
- Records are located with the AFL of the card, instead of always reading record 1 of SFI 3.
- The PDOL is answered with properly sized data, and both GPO response formats are supported.
- Card data is also read from Track 2, and 15-digit card numbers (Amex) are no longer reported as invalid.
- The issuer lookup is skipped when `BIN_LIST_API_URL` is not set, instead of crashing.
- `autoConnect: false` and `autoDisconnect: false` were ignored by `Device`.
- `device.execute()` passes all its arguments to the command.

### Security

- Only the first 8 digits of the card number are sent to the issuer lookup API, instead of the full number.
- All dependencies updated, `node-fetch` and `dotenv` removed, `hackrf.js` made optional.
