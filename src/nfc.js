import nfcPcsc from 'nfc-pcsc'
import creditCardType from 'credit-card-type'
import Card from './Card.js'
import { readCardData } from './emv.js'
import { formatExpiry } from './utils/dateUtil.js'

const nfc = new nfcPcsc.NFC()
let closing = false

nfc.on('reader', (reader) => {
  console.info(`${reader.name}  device attached`)

  reader.autoProcessing = false

  reader.on('card', async ({ atr }) => {
    console.info(`${reader.name}  card detected`)

    try {
      // Card talks to the underlying pcsclite reader
      const data = await readCardData(new Card(reader.reader, atr, reader.connection.protocol))

      if (data && data.number) {
        const [cardType] = creditCardType(data.number)

        console.info('card type:', cardType ? cardType.niceType : data.application)
        console.info('card number:', data.number)
        console.info('card expiry date (MM/YY):', data.expiry ? formatExpiry(data.expiry) : 'unknown')
        console.info('is valid:', data.isValid)
      } else {
        console.error('Card number not found!')
      }
    } catch (error) {
      console.error('ERROR:', error.message)
    } finally {
      closing = true
      reader.close()
      nfc.close()
    }
  })

  reader.on('card.off', () => {
    console.info(`${reader.name}  card removed`)
  })

  reader.on('error', (err) => {
    // Closing cancels the pending status request, which is reported as an error
    if (!closing) {
      console.error(`${reader.name}  an error occurred`, err)
    }
  })

  reader.on('end', () => {
    console.info(`${reader.name}  device removed`)
  })
})

nfc.on('error', (err) => {
  if (!closing) {
    console.error('An error occurred:', err)
  }
})
