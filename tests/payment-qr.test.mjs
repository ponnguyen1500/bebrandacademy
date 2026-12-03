import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVietQrPayload, crc16Ccitt, PAYMENT_ACCOUNT } from '../shared/payment-qr.mjs';

test('matches the published VietQR sample including checksum', () => {
  assert.equal(buildVietQrPayload({ bankBin: '970415', accountNo: '113366668888', amount: 79000, transferContent: 'Ung Ho Quy Vac Xin' }),
    '00020101021238560010A0000007270126000697041501121133666688880208QRIBFTTA53037045405790005802VN62220818Ung Ho Quy Vac Xin63043ACF');
});

test('ACB QR retains the exact payee account, amount and complete memo', () => {
  const payload = buildVietQrPayload({ amount: 849000, transferContent: 'NGUYENVANA_01234567_combo234' });
  const parse = text => { const entries = {}; for (let i = 0; i < text.length;) { const id = text.slice(i, i + 2); const len = Number(text.slice(i + 2, i + 4)); entries[id] = text.slice(i + 4, i + 4 + len); i += 4 + len; } return entries; };
  const fields = parse(payload);
  const account = parse(parse(fields['38'])['01']);
  assert.equal(account['00'], '970416');
  assert.equal(account['01'], '90619958');
  assert.equal(PAYMENT_ACCOUNT.accountName, 'Nguyen Thi Kim Oanh');
  assert.equal(fields['54'], '849000');
  assert.equal(fields['53'], '704');
  assert.equal(parse(fields['62'])['08'], 'NGUYENVANA_01234567_combo234');
  assert.equal(fields['63'], crc16Ccitt(payload.slice(0, -4)));
});

test('never renders an ambiguous amount or silently truncates a long memo', () => {
  assert.throws(() => buildVietQrPayload({ amount: null, transferContent: 'A_01234567_buoi02' }));
  assert.throws(() => buildVietQrPayload({ amount: 299000, transferContent: 'A'.repeat(51) }));
  assert.throws(() => buildVietQrPayload({ amount: 299000, transferContent: 'Tên có dấu' }));
});
