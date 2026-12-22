import pcsc from 'pcsclite'
import chalk from 'chalk'
import Card from './Card.js'
import { readCardData } from './emv.js'
import { formatExpiry } from './utils/dateUtil.js'

try {
  process.loadEnvFile()
} catch {
  // .env is optional
}

const app = pcsc()

async function showCard(reader, atr, protocol) {
  const card = new Card(reader, atr, protocol)

  // More info about ATR here: https://www.eftlab.com/knowledge-base/171-atr-list-full/
  console.info('ATR =', card.getAtr())

  const data = await readCardData(card)

  if (!data || !data.number) {
    console.error('Card number not found!')

    return
  }

  console.info('application:', chalk.blue.bold(data.application))
  console.info('card number:', chalk.blue.bold(data.number))
  console.info('card expiry date (MM/YY):', chalk.blue.bold(data.expiry ? formatExpiry(data.expiry) : 'unknown'))
  console.info('is valid:', chalk.blue.bold(data.isValid))

  const issuer = await card.getIssuer(data.number)

  if (issuer) {
    console.info('card scheme:', chalk.blue.bold(issuer.scheme))
    console.info('card type:', chalk.blue.bold(issuer.type))
    console.info('card brand:', chalk.blue.bold(issuer.brand))
    console.info('card country:', chalk.blue.bold(issuer.country?.name))
    console.info('card bank name:', chalk.blue.bold(issuer.bank?.name))
  }
}

app.on('reader', (reader) => {
  console.info('New reader detected', reader.name)

  reader.on('error', (err) => {
    console.error('Error(', reader.name, '):', err.message)
  })

  reader.on('status', (status) => {
    const changes = reader.state ^ status.state

    if ((changes & reader.SCARD_STATE_EMPTY) && (status.state & reader.SCARD_STATE_EMPTY)) {
      console.info('Card removed')
      reader.disconnect(reader.SCARD_LEAVE_CARD, (err) => {
        if (err) {
          console.error(err)
        }
      })
    } else if ((changes & reader.SCARD_STATE_PRESENT) && (status.state & reader.SCARD_STATE_PRESENT)) {
      console.info('Card inserted')
      reader.connect({ share_mode: reader.SCARD_SHARE_SHARED }, (err, protocol) => {
        if (err) {
          console.error(err)

          return
        }

        showCard(reader, status.atr, protocol)
          .catch((error) => console.error('ERROR:', error.message))
          .finally(() => {
            reader.close()
            app.close()
          })
      })
    }
  })

  reader.on('end', () => {
    console.info('Reader', reader.name, 'removed')
  })
})

app.on('error', (error) => {
  console.error('PCSC error', error.message)
})
