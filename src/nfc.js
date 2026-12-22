import creditCardType from 'credit-card-type'
import { readCardData } from './emv.js'
import { formatExpiry } from './utils/dateUtil.js'
import { watchCard } from './utils/watchCard.js'

watchCard(async (card) => {
  const data = await readCardData(card)

  if (!data || !data.number) {
    console.error('Card number not found!')

    return
  }

  const [cardType] = creditCardType(data.number)

  console.info('card type:', cardType ? cardType.niceType : data.application)
  console.info('card number:', data.number)
  console.info('card expiry date (MM/YY):', data.expiry ? formatExpiry(data.expiry) : 'unknown')
  console.info('is valid:', data.isValid)
})
