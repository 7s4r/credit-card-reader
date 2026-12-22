import { randomBytes } from 'node:crypto'
// @ts-expect-error node-tlv has no types
import tlv from 'node-tlv'
import luhn from 'fast-luhn'
import { aidList } from './codes.js'

// Terminal values sent when the card asks for them in its PDOL.
// Any other requested element is filled with zeros, as allowed by EMV Book 3 (5.4).
/** @type {Record<string, (length: number) => string>} */
const terminalData = {
  '9F66': () => '26000000', // Terminal Transaction Qualifiers, needed by contactless Visa
  '9F1A': () => '0250',     // Terminal country code (France)
  '5F2A': () => '0978',     // Transaction currency code (EUR)
  '9A': () => new Date().toISOString().slice(2, 10).replaceAll('-', ''),
  '9F37': (length) => randomBytes(length).toString('hex'),
}

// A DOL is a list of tag + length, without values
/** @param {string} dol */
export function parseDol(dol) {
  const bytes = Buffer.from(dol, 'hex')
  /** @type {{ tag: string, length: number }[]} */
  const items = []
  let i = 0

  while (i < bytes.length) {
    const start = i

    if ((bytes[i++] & 0x1F) === 0x1F) {
      while (bytes[i++] & 0x80);
    }

    items.push({
      tag: bytes.subarray(start, i).toString('hex').toUpperCase(),
      length: bytes[i++] || 0,
    })
  }

  return items
}

/** @param {string | null} [pdol] */
export function buildPdolData(pdol) {
  return parseDol(pdol || '').map(({ tag, length }) => {
    const value = terminalData[tag] ? terminalData[tag](length) : ''

    return value.length === length * 2 ? value : '00'.repeat(length)
  }).join('')
}

// Each AFL entry is 4 bytes: SFI, first record, last record, records used for offline authentication
/** @param {string} afl */
export function parseAfl(afl) {
  return (afl.match(/.{8}/g) || []).map((entry) => ({
    sfi: parseInt(entry.substring(0, 2), 16) >> 3,
    recordStart: parseInt(entry.substring(2, 4), 16),
    recordEnd: parseInt(entry.substring(4, 6), 16),
  }))
}

/**
 * @param {any} tags
 * @param {string} tag
 * @returns {string | null}
 */
function findValue(tags, tag) {
  const found = tags.find(tag)

  return found ? found.value : null
}

// GPO answers with either template 80 (AIP + AFL concatenated) or template 77 (TLV)
/**
 * @param {string} gpoData
 * @returns {string}
 */
function findAfl(gpoData) {
  if (gpoData.startsWith('80')) {
    return tlv.parse(gpoData).value.substring(4)
  }

  return findValue(tlv.parse(gpoData), '94') || ''
}

// Look for PAN (5A) and expiry (5F24, YYMMDD), or both in Track 2 (57: PAN 'D' YYMM...)
/**
 * @param {string} data
 * @returns {{ number: string | null, expiry: string | null }}
 */
export function extractCardData(data) {
  const tags = tlv.parse(data)
  const track2 = (findValue(tags, '57') || '').toUpperCase().match(/^(\d+)D(\d{4})/)
  const number = findValue(tags, '5A')

  return {
    // A PAN with an odd number of digits (Amex) is padded with F
    number: number ? number.replace(/F+$/i, '') : track2 && track2[1],
    expiry: findValue(tags, '5F24') || (track2 && track2[2]),
  }
}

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
export async function readCardData(card) {
  for (const { name, value } of aidList) {
    const selectResponse = await card.selectFile(value)

    if (!selectResponse.isOk()) {
      continue
    }

    const pdol = findValue(tlv.parse(selectResponse.getDataOnly()), '9F38')
    const gpoResponse = await card.getProcessingOptions(buildPdolData(pdol))

    if (!gpoResponse.isOk()) {
      throw new Error(`GET PROCESSING OPTIONS failed: ${gpoResponse.getStatusCode()} ${gpoResponse.meaning()}`)
    }

    const gpoData = gpoResponse.getDataOnly()
    let { number, expiry } = gpoData.startsWith('80') ? { number: null, expiry: null } : extractCardData(gpoData)

    for (const { sfi, recordStart, recordEnd } of parseAfl(findAfl(gpoData))) {
      for (let record = recordStart; record <= recordEnd && !(number && expiry); record++) {
        const response = await card.readRecord(record, (sfi << 3) | 0x04)

        if (response.isOk()) {
          const data = extractCardData(response.getDataOnly())

          number = number || data.number
          expiry = expiry || data.expiry
        }
      }
    }

    return {
      application: name,
      number: number || null,
      expiry: expiry || null,
      isValid: number !== null && luhn(number),
    }
  }

  return null
}
