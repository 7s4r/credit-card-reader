# credit-card-reader

Easy reading on credit cards over PC/SC or NFC with Node.js

## Requirements

[Node.js](https://nodejs.org/) 22 (>= 22.21) or >= 24.10

For Debian/Ubuntu users, you must also install this packages:

```
apt-get install libpcsclite1 libpcsclite-dev pcscd
```

On MacOS, PC/SC is already installed.

## Hardware requirements

[Gemalto chip smart card reader](https://amzn.to/3caTTVQ)

[ACS NFC smard card reader](https://amzn.to/3v7zycu)

## Use as a library

```
npm install credit-card-reader
```

```js
import { Device, readCardData } from 'credit-card-reader'

const device = new Device()

device.on('error', console.error)

device.on('card-connected', async ({ card }) => {
  try {
    // { application, number, expiry, isValid }, or null if the card is not supported
    console.log(await readCardData(card))
  } catch (error) {
    console.error(error)
  }
})
```

`Card`, `ApduCommand`, `ApduResponse`, `hexUtil` and the EMV code tables are exported too.

TypeScript types are included. They need `@types/node`.

## Run the scripts

Clone the repository, then install the dependencies.

```
npm install
```

## Get data from card by chip

```
node src/chip.js
```

To also display the issuer (scheme, type, brand, country, bank), set the URL of a
[binlist](https://binlist.net/) compatible API in a `.env` file. Only the first 8 digits
of the card number are sent.

```
BIN_LIST_API_URL=https://lookup.binlist.net
```

## Get data from card by NFC

```
node src/nfc.js
```

## HackRF (WIP)

`hackrf.js` is an optional dependency.

```
node src/hackrf.js
```

## Release

Pushing a `v*` tag publishes the package to npm through
[trusted publishing](https://docs.npmjs.com/trusted-publishers), see `.github/workflows/publish.yml`.
The tag must match the version in `package.json`.

The types in `types/` are generated from the JSDoc comments: run `npm run types` and commit the result
after changing the API.

```
npm version patch
git push --follow-tags
```

## License

[MIT](LICENSE)
