import pcsc from 'pcsclite'
import Card from '../Card.js'

/**
 * Wait for a card on any PC/SC reader (chip or NFC), pass it to the handler, then close everything.
 * @param {(card: Card) => Promise<void>} handler
 */
export function watchCard(handler) {
  const app = pcsc()
  // Closing cancels the pending status request, which can be reported as an error
  let closing = false
  const readers = new Set()

  app.on('reader', (reader) => {
    console.info('New reader detected', reader.name)
    readers.add(reader)

    reader.on('error', (err) => {
      if (!closing) {
        console.error('Error(', reader.name, '):', err.message)
      }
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

          handler(new Card(reader, status.atr, protocol))
            .catch((error) => console.error('ERROR:', error.message))
            .finally(() => {
              closing = true
              readers.forEach((item) => item.close())
              app.close()
            })
        })
      }
    })

    reader.on('end', () => {
      readers.delete(reader)
      console.info('Reader', reader.name, 'removed')
    })
  })

  app.on('error', (error) => {
    if (!closing) {
      console.error('PCSC error', error.message)
    }
  })
}
