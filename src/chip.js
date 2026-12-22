import chalk from 'chalk'
import { readCardData } from './emv.js'
import { formatExpiry } from './utils/dateUtil.js'
import { watchCard } from './utils/watchCard.js'

try {
  process.loadEnvFile()
} catch {
  // .env is optional
}

watchCard(async (card) => {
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
})
