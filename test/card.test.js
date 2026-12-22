import test from 'node:test'
import assert from 'node:assert/strict'
import * as lib from '../src/index.js'
import { buildPdolData, extractCardData, parseAfl, parseDol } from '../src/emv.js'

const { ApduCommand, ApduResponse, Card, Device, readCardData } = lib
const atr = Buffer.from('3b00', 'hex')

// Fake pcsclite reader: maps command prefixes to responses, anything else is "file not found"
function fakeReader(responses) {
  const sent = []

  return {
    sent,
    transmit(data, length, protocol, callback) {
      const command = data.toString('hex')
      const key = Object.keys(responses).find((prefix) => command.startsWith(prefix))

      sent.push(command)
      setImmediate(callback, null, Buffer.from(key ? responses[key] : '6a82', 'hex'))
    },
  }
}

// Device without its constructor, which needs a running PC/SC daemon
function fakeDevice(reader) {
  return Object.assign(Object.create(Device.prototype), { reader })
}

test('reads a card through its AFL, on record 2 of SFI 2', async () => {
  const reader = fakeReader({
    '00a4040007a0000000041010': '6f098407a00000000410109000',
    '80a80000028300': '770a82021980940410020200' + '9000',
    '00b20214': '70105a0855555555555544445f2403281231' + '9000',
  })
  const data = await readCardData(new Card(reader, atr, 1))

  assert.deepEqual(data, { application: 'Mastercard', number: '5555555555554444', expiry: '281231', isValid: true })
})

test('answers the PDOL and reads Track 2 from a GPO response', async () => {
  const reader = fakeReader({
    '00a4040007a0000000031010': '6f158407a0000000031010a50a9f38079f66049f1a029a' + '9000',
    '80a80000': '7713' + '5711' + '4111111111111111d28122010000000000' + '9000',
  })
  const data = await readCardData(new Card(reader, atr, 1))

  assert.equal(data.number, '4111111111111111')
  assert.equal(data.expiry, '2812')
  assert.ok(reader.sent.some((command) => command.startsWith('80a8000008830626000000' + '0250')))
})

test('supports GPO format 1 (template 80), 61xx and 6cxx', async () => {
  const reader = fakeReader({
    '00a4040007a0000000031010': '6104',
    '00c0000004': '6f0284009000',
    '80a80000': '8006198008010100' + '9000',
    '00b2010c00': '6c12',
    '00b2010c12': '70105a0841111111111111115f2403281231' + '9000',
  })
  const data = await readCardData(new Card(reader, atr, 1))

  assert.equal(data.number, '4111111111111111')
})

test('works through a Device, and returns null for an unknown card', { timeout: 2000 }, async () => {
  assert.equal(await readCardData(new Card(fakeDevice(fakeReader({})), atr, 1)), null)
})

test('device.execute passes every argument', async () => {
  const reader = fakeReader({ '00b20214': '9000' })
  const device = fakeDevice(reader)

  device.setCard(new Card(device, atr, 1))

  assert.ok((await device.execute('readRecord', 2, 0x14)).isOk())
})

test('rejects on transmission errors and on refused GPO', async () => {
  const broken = { transmit: (data, length, protocol, callback) => callback(new Error('unplugged')) }

  await assert.rejects(new Card(broken, atr, 1).selectFile('A0000000041010'), /unplugged/)

  const refused = fakeReader({ '00a4': '6f0284009000', '80a8': '6985' })

  await assert.rejects(readCardData(new Card(refused, atr, 1)), /6985/)
})

test('selectFile accepts hex strings and byte arrays', async () => {
  const reader = fakeReader({ '00a4': '9000' })
  const card = new Card(reader, atr, 1)

  await card.selectFile('A0000000041010')
  await card.selectFile([0xA0, 0, 0, 0, 4, 0x10, 0x10])
  assert.equal(reader.sent[0], reader.sent[1])
})

test('strips the padding of 15-digit numbers', () => {
  assert.equal(extractCardData('700a5a08378282246310005f').number, '378282246310005')
})

test('DOL and AFL parsing', () => {
  assert.deepEqual(parseDol('9F66049A03'), [{ tag: '9F66', length: 4 }, { tag: '9A', length: 3 }])
  assert.equal(buildPdolData('9F6604' + '9F0206'), '26000000' + '000000000000')
  assert.match(buildPdolData('9F37049A03'), /^[0-9a-f]{8}\d{6}$/)
  assert.equal(buildPdolData(null), '')
  assert.deepEqual(parseAfl('0801010010010201'), [
    { sfi: 1, recordStart: 1, recordEnd: 1 },
    { sfi: 2, recordStart: 1, recordEnd: 2 },
  ])
})

test('APDU encoding and status', () => {
  assert.equal(new ApduCommand({ cla: 0, ins: 0xA4, p1: 4, p2: 0, data: [1, 2] }).toString(), '00a4040002010200')
  assert.equal(new ApduCommand({ cla: 0, ins: 0xC0, p1: 0, p2: 0, le: 16 }).toString(), '00c0000010')
  assert.equal(new ApduResponse(Buffer.from('6700', 'hex')).meaning(), 'Wrong length')
})

test('getIssuer only sends the BIN, and is skipped without URL', async (t) => {
  const card = new Card({}, atr, 1)
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ scheme: 'visa' }))

  assert.equal(await card.getIssuer('4111111111111111', ''), null)
  assert.equal(mock.mock.callCount(), 0)
  assert.deepEqual(await card.getIssuer('4111111111111111', 'https://bin.test'), { scheme: 'visa' })
  assert.equal(mock.mock.calls[0].arguments[0], 'https://bin.test/41111111')
})
