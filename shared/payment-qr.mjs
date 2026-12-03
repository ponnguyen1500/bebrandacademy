// NAPAS account-transfer payload. QR generation stays in the browser: the
// attendee's name/phone/transfer memo are never sent to an image service.
// Bank BIN reference: https://www.vietqr.io/api-bank
// Published payload example: https://www.vietqr.io/generate
export const PAYMENT_ACCOUNT = Object.freeze({
  bank: 'ACB',
  bankBin: '970416',
  accountNo: '90619958',
  accountName: 'Nguyen Thi Kim Oanh',
});

function tlv(id, value) {
  const text = String(value);
  if (text.length > 99 || /[^\x20-\x7e]/.test(text)) throw new Error('Invalid QR field');
  return `${id}${String(text.length).padStart(2, '0')}${text}`;
}

export function crc16Ccitt(text) {
  let crc = 0xffff;
  for (const char of text) {
    crc ^= char.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildVietQrPayload({ bankBin = PAYMENT_ACCOUNT.bankBin, accountNo = PAYMENT_ACCOUNT.accountNo, amount, transferContent }) {
  if (!/^\d{6}$/.test(bankBin) || !/^\d{6,19}$/.test(accountNo)) throw new Error('Invalid bank account');
  if (!Number.isSafeInteger(amount) || amount <= 0 || String(amount).length > 13) throw new Error('Invalid amount');
  if (typeof transferContent !== 'string' || !/^[A-Za-z0-9_ ]{1,50}$/.test(transferContent)) throw new Error('Invalid transfer content');
  const account = tlv('00', bankBin) + tlv('01', accountNo);
  const merchant = tlv('00', 'A000000727') + tlv('01', account) + tlv('02', 'QRIBFTTA');
  const payload = tlv('00', '01') + tlv('01', '12') + tlv('38', merchant)
    + tlv('53', '704') + tlv('54', amount) + tlv('58', 'VN')
    + tlv('62', tlv('08', transferContent)) + '6304';
  return payload + crc16Ccitt(payload);
}
