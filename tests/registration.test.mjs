import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { buildTransferContent, getRegistrationOffer, validateRegistration, MAX_TRANSFER_CONTENT_LENGTH } from '../shared/registration.mjs';
import { createRegistrationHandler } from '../netlify/functions/talkshow-registration.mjs';

const NOW = Date.parse('2026-12-04T10:00:00+07:00');
const ID = '12345678-1234-4234-9234-123456789abc';
const VALID = {
  registrationId: ID, fullName: 'Nguyễn Văn A', phone: '0901234567',
  email: 'registration-test@example.com', position: 'Marketer', industry: 'Giáo dục',
  purpose: 'Hệ thống hóa kiến thức', speakerQuestion: '', source: 'ads', sourceOther: '',
  plan: 'series', session: '', website: '',
};
const ENV = { TALKSHOW_APPS_SCRIPT_URL: 'https://script.google.com/macros/s/test-deployment/exec', TALKSHOW_REGISTRATION_SECRET: 'testing-only-token-0123456789-ABCDEF' };
const request = (data = VALID, options = {}) => new Request('https://bebrandacademy.com/api/talkshow-registration', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://bebrandacademy.com', ...options.headers }, body: JSON.stringify(data),
});
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const receipt = { ok: true, persisted: true, registrationId: ID, duplicate: false };

test('server-derived offers charge only the selected payable sessions', () => {
  const combo = getRegistrationOffer({ plan: 'series' }, NOW);
  assert.equal(combo.amount, 849000);
  assert.deepEqual(combo.sessionIds, ['02', '03', '04']);
  const single = getRegistrationOffer({ plan: 'single', session: '03' }, NOW);
  assert.equal(single.amount, 299000);
  assert.equal(single.transferSuffix, 'buoi03');
  assert.equal(getRegistrationOffer({ plan: 'group' }, NOW).canPay, false);
  assert.equal(getRegistrationOffer({ plan: 'consultation', session: '05' }, NOW).amount, null);
  assert.equal(getRegistrationOffer({ plan: 'single', session: '05' }, NOW).valid, false);
  assert.equal(getRegistrationOffer({ plan: 'group', session: '05' }, NOW).valid, true);
  assert.equal(getRegistrationOffer({ plan: 'group', session: '05' }, NOW).amount, null);
});

test('published offers do not invent an automatic expiry for recorded-session rights', () => {
  const start = Date.parse('2026-12-12T14:00:00+07:00');
  assert.equal(getRegistrationOffer({ plan: 'series' }, start - 1).valid, true);
  assert.equal(getRegistrationOffer({ plan: 'series' }, start).valid, true);
  assert.equal(getRegistrationOffer({ plan: 'single', session: '02' }, start).valid, true);
  assert.equal(getRegistrationOffer({ plan: 'single', session: '03' }, start).valid, true);
});

test('transfer memo handles Vietnamese Đ/accents and retains the entire name', () => {
  assert.equal(buildTransferContent('Đặng Thị Ánh', '090 123 4567', { plan: 'series' }, NOW), 'DANGTHIANH_0901234567_combo234');
  assert.equal(buildTransferContent('Nguyễn Văn A', '01234567', { plan: 'single', session: '02' }, NOW), 'NGUYENVANA_01234567_buoi02');
  const memo = buildTransferContent('Nguyễn '.repeat(12), '0901234567', { plan: 'series' }, NOW);
  assert.ok(memo.length > MAX_TRANSFER_CONTENT_LENGTH);
  assert.equal(memo, 'NGUYEN'.repeat(12) + '_0901234567_combo234');
  assert.equal(buildTransferContent('Nguyễn Văn A', '0901234567', { plan: 'group' }, NOW), '');
});

test('validation handles other source, telephone bounds, optional speaker question, and tampered fields', () => {
  const normalized = validateRegistration({ ...VALID, fullName: '  Nguyễn Văn A  ', phone: '+84 (90) 123-4567' }, NOW);
  assert.equal(normalized.ok, true);
  assert.equal(normalized.value.phone, '84901234567');
  assert.equal(normalized.value.transferContent, 'NGUYENVANA_84901234567_combo234');
  assert.ok(validateRegistration({ ...VALID, source: 'other' }, NOW).errors.sourceOther);
  assert.ok(validateRegistration({ ...VALID, phone: '1234567' }, NOW).errors.phone);
  assert.ok(validateRegistration({ ...VALID, phone: '1'.repeat(16) }, NOW).errors.phone);
  assert.ok(validateRegistration({ ...VALID, amount: 1 }, NOW).errors.form);
  assert.ok(validateRegistration({ ...VALID, website: 'spam.example' }, NOW).errors.website);
  assert.ok(validateRegistration({ ...VALID, email: 'wrong@' }, NOW).errors.email);
  assert.equal(validateRegistration({ ...VALID, plan: '', session: '05' }, NOW).value.offer.canPay, false);
});

test('function sends normalized allowed fields and waits for persisted acknowledgement', async () => {
  let captured;
  const handler = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: async (url, options) => {
    captured = { url, ...options, body: JSON.parse(options.body) };
    return json(receipt);
  } });
  const response = await handler(request({ ...VALID, phone: '090 123 4567' }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, registrationId: ID, duplicate: false });
  assert.equal(captured.url, ENV.TALKSHOW_APPS_SCRIPT_URL);
  assert.equal(captured.body.registration.phone, '0901234567');
  assert.equal(captured.body.registration.offer, undefined);
  assert.equal(captured.redirect, 'follow');
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('function refuses unconfirmed, malformed, mismatched and failed upstream receipts', async () => {
  for (const body of [{ ok: true }, { ...receipt, persisted: false }, { ...receipt, registrationId: 'wrong' }, { ...receipt, duplicate: undefined }, ...['write_failed', 'schema_mismatch', 'validation_failed', 'unauthorized', 'busy'].map(code => ({ ok: false, code }))]) {
    let calls = 0;
    const handler = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: async () => { calls++; return json(body); } });
    const response = await handler(request());
    assert.equal(response.status, 502);
    assert.equal((await response.json()).ok, false);
    assert.equal(calls, 1, 'definitive receipts must never be retried');
  }
  let malformedCalls = 0;
  const malformed = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: async () => { malformedCalls++; return new Response('<html>Sign in</html>'); } });
  assert.equal((await malformed(request())).status, 502);
  assert.equal(malformedCalls, 1);
  let rejectedCalls = 0;
  const rejected = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: async () => { rejectedCalls++; return json({ ok: false }, 503); } });
  assert.equal((await rejected(request())).status, 502);
  assert.equal(rejectedCalls, 1);
  let transportCalls = 0;
  const failed = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: async () => { transportCalls++; throw new Error('network failure with private details'); } });
  const response = await failed(request());
  assert.equal(response.status, 502);
  assert.equal((await response.text()).includes('private details'), false);
  assert.equal(transportCalls, 2);
});

test('function preserves duplicate success and rejects changed idempotency payloads', async () => {
  const duplicate = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: async () => json({ ...receipt, duplicate: true }) });
  assert.equal((await (await duplicate(request())).json()).duplicate, true);
  let calls = 0;
  const conflict = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: async () => { calls++; return json({ ok: false, code: 'id_conflict' }); } });
  assert.equal((await conflict(request())).status, 409);
  assert.equal(calls, 1);
});

test('function fails safely before forwarding invalid origin, body, config and honeypot', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; return json(receipt); };
  const handler = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl });
  assert.equal((await handler(request(VALID, { headers: { Origin: 'https://evil.example' } }))).status, 403);
  assert.equal((await handler(request(VALID, { headers: { 'Content-Type': 'text/plain' } }))).status, 415);
  assert.equal((await handler(request({ ...VALID, website: 'bot' }))).status, 400);
  assert.equal((await handler(request({ ...VALID, purpose: 'a'.repeat(40000) }))).status, 413);
  const unavailable = createRegistrationHandler({ env: {}, now: () => NOW, fetchImpl });
  assert.equal((await unavailable(request())).status, 503);
  const direct = new Request('https://bebrandacademy.com/.netlify/functions/talkshow-registration', { method: 'POST', headers: { Origin: 'https://bebrandacademy.com' } });
  assert.equal((await handler(direct)).status, 404);
  assert.equal(calls, 0);
});

const appScriptSource = fs.readFileSync(new URL('../integrations/google-apps-script/Code.gs', import.meta.url), 'utf8');
const scriptContext = vm.createContext({ SpreadsheetApp: { flush() {} } });
vm.runInContext(appScriptSource, scriptContext);
const HEADERS = Array.from(vm.runInContext('REGISTRATION_HEADERS', scriptContext));

function sheetFixture(rows = []) {
  const data = [HEADERS.slice(), ...rows.map(row => row.slice())];
  const formats = [];
  return { data, formats, getLastRow: () => 1000, getMaxRows: () => 1000,
    getRange(row, col, height, width) {
      return {
        getValues: () => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => data[row - 1 + y]?.[col - 1 + x] ?? '')),
        setValues(values) { values.forEach((valuesRow, y) => { data[row - 1 + y] ||= []; valuesRow.forEach((value, x) => { data[row - 1 + y][col - 1 + x] = value; }); }); return this; },
        setNumberFormat(format) {
          if (width !== 1) throw new Error('Vui lòng chỉ chọn trong một cột duy nhất để thực hiện các thao tác áp dụng cho cột.');
          formats.push({ row, col, height, width, format }); return this;
        },
      };
    },
  };
}
function lockFixture(available = true) { return { acquired: 0, released: 0, tryLock() { this.acquired++; return available; }, releaseLock() { this.released++; } }; }

test('Apps Script bundled validation exactly matches browser/server shared source', () => {
  const shared = fs.readFileSync(new URL('../shared/registration.mjs', import.meta.url), 'utf8').replaceAll('export ', '');
  assert.ok(appScriptSource.includes(shared));
});

test('Apps Script lock plus full-column UUID search prevents non-adjacent duplicates', () => {
  const value = validateRegistration(VALID, NOW).value;
  const sheet = sheetFixture();
  const lock = lockFixture();
  const first = scriptContext.persistRegistration_(value, sheet, lock, '2026-12-04 10:00:00');
  assert.equal(first.persisted, true);
  assert.equal(first.duplicate, false);
  sheet.data.push(['unrelated-later-row']);
  const second = scriptContext.persistRegistration_(value, sheet, lock, '2026-12-04 10:00:01');
  assert.equal(second.duplicate, true);
  assert.equal(sheet.data.length, 3);
  assert.equal(lock.released, 2);
  assert.equal(sheet.data[1][6], '0901234567');
  assert.ok(sheet.formats.some(format => format.col === 7 && format.width === 1 && format.format === '@'));
  assert.equal(sheet.data[1][15], 'Chờ đối soát');
  assert.equal(sheet.data[1][17], 'Chưa gửi');
});

test('Apps Script rejects schema drift, lock contention and conflicting retry without overwriting', () => {
  const value = validateRegistration(VALID, NOW).value;
  const sheet = sheetFixture();
  assert.equal(scriptContext.persistRegistration_(value, sheet, lockFixture(false), 'now').code, 'busy');
  sheet.data[0][0] = 'Wrong header';
  assert.equal(scriptContext.persistRegistration_(value, sheet, lockFixture(), 'now').code, 'schema_mismatch');
  sheet.data[0] = HEADERS.slice();
  scriptContext.persistRegistration_(value, sheet, lockFixture(), 'now');
  const conflict = scriptContext.persistRegistration_({ ...value, email: 'different@example.com' }, sheet, lockFixture(), 'later');
  assert.equal(conflict.code, 'id_conflict');
  assert.equal(sheet.data.length, 2);
  assert.equal(sheet.data[1][7], VALID.email);
});

test('Apps Script neutralizes formula inputs, never treats declared payment as confirmed, and authenticates', () => {
  const value = validateRegistration({ ...VALID, speakerQuestion: '=IMPORTXML("https://example.com","//x")' }, NOW).value;
  const sheet = sheetFixture();
  scriptContext.persistRegistration_(value, sheet, lockFixture(), 'now');
  assert.equal(sheet.data[1][11].startsWith("'="), true);
  assert.equal(scriptContext.persistRegistration_(value, sheet, lockFixture(), 'later').duplicate, true);
  assert.equal(scriptContext.constantTimeToken_(ENV.TALKSHOW_REGISTRATION_SECRET, ENV.TALKSHOW_REGISTRATION_SECRET), true);
  assert.equal(scriptContext.constantTimeToken_('x' + ENV.TALKSHOW_REGISTRATION_SECRET.slice(1), ENV.TALKSHOW_REGISTRATION_SECRET), false);
  assert.equal(scriptContext.constantTimeToken_('', ''), false);
});

test('Apps Script writes native Date values and leaves payment blank for consultation', () => {
  const value = validateRegistration({ ...VALID, plan: 'consultation', session: '05' }, NOW).value;
  const sheet = sheetFixture();
  const date = new Date(NOW);
  scriptContext.persistRegistration_(value, sheet, lockFixture(), date);
  assert.equal(sheet.data[1][1], date);
  assert.equal(sheet.data[1][4], '');
  assert.equal(sheet.data[1][15], '');
  assert.equal(sheet.data.length, 2);
});

test('Apps Script native Table formatting targets individual columns and classifies the live error', () => {
  const sheet = sheetFixture();
  assert.throws(() => sheet.getRange(2, 3, 1, 2).setNumberFormat('@'), /một cột duy nhất/);
  const value = validateRegistration(VALID, NOW).value;
  const saved = scriptContext.persistRegistration_(value, sheet, lockFixture(), new Date(NOW));
  assert.equal(saved.persisted, true);
  assert.ok(sheet.formats.every(format => format.width === 1));
  assert.deepEqual(sheet.formats.filter(format => format.format === '@').map(format => format.col), [1, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  assert.equal(sheet.data[1][6], '0901234567');
  for (const message of ['Vui lòng chỉ chọn trong một cột duy nhất để thực hiện các thao tác áp dụng cho cột.', 'Please select a single column to perform column operations.']) {
    assert.equal(scriptContext.diagnosticExceptionKind_({ message }), 'typed_column_format');
  }
});

test('Netlify diagnostic logs identify response stages without secrets, PII or raw errors', async () => {
  const logs = [];
  const originalWarn = console.warn;
  const privateText = `${ENV.TALKSHOW_REGISTRATION_SECRET} ${VALID.fullName} ${VALID.email} ${VALID.phone} ${ID}`;
  console.warn = text => logs.push(JSON.parse(text));
  try {
    const cases = [
      { stage: 'upstream_fetch', status: null, code: null, fetchImpl: async () => { throw new TypeError(privateText); } },
      { stage: 'upstream_status', status: 403, code: null, fetchImpl: async () => new Response(privateText, { status: 403 }) },
      { stage: 'receipt_json', status: 200, code: null, fetchImpl: async () => new Response(privateText) },
      { stage: 'receipt_validation', status: 200, code: 'unauthorized', fetchImpl: async () => json({ ok: false, code: 'unauthorized', secret: privateText }) },
      { stage: 'receipt_validation', status: 200, code: 'write_failed', receiverStage: 'format_text', receiverErrorKind: 'typed_column_format', fetchImpl: async () => json({ ok: false, code: 'write_failed', diagnosticStage: 'format_text', diagnosticErrorKind: 'typed_column_format' }) },
      { stage: 'receipt_validation', status: 200, code: null, fetchImpl: async () => {
        const response = json({ ok: false, code: privateText, diagnosticStage: privateText, diagnosticErrorKind: privateText });
        Object.defineProperty(response, 'url', { value: `https://script.googleusercontent.com/private?token=${ENV.TALKSHOW_REGISTRATION_SECRET}` });
        return response;
      } },
    ];
    for (const entry of cases) {
      const handler = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: entry.fetchImpl });
      const response = await handler(request());
      assert.equal(response.status, 502);
      const publicBody = await response.json();
      assert.equal(publicBody.diagnosticStage, undefined);
      assert.equal(publicBody.diagnosticErrorKind, undefined);
      const last = logs.at(-1);
      assert.equal(last.stage, entry.stage);
      assert.equal(last.upstreamStatus, entry.status);
      assert.equal(last.receiverCode, entry.code);
      assert.equal(last.receiverStage, entry.receiverStage || null);
      assert.equal(last.receiverErrorKind, entry.receiverErrorKind || null);
      assert.equal(typeof last.timedOut, 'boolean');
      assert.ok(last.elapsedMs >= 0 && last.elapsedMs < 30000);
    }
    assert.equal(logs.at(-1).responseHost, 'script.googleusercontent.com');
    const serialized = JSON.stringify(logs);
    for (const sensitive of [ENV.TALKSHOW_REGISTRATION_SECRET, VALID.fullName, VALID.email, VALID.phone, ID, '/private?token=']) assert.equal(serialized.includes(sensitive), false);
  } finally { console.warn = originalWarn; }
});

test('Apps Script diagnostic logs locate live write failures and redact all submitted values', () => {
  const privateText = `${ENV.TALKSHOW_REGISTRATION_SECRET} ${VALID.fullName} ${VALID.email} ${VALID.phone} ${ID}`;
  for (const failingStage of ['format_text', 'write_values', 'format_date', 'format_amount', 'flush']) {
    const sheet = sheetFixture();
    const getRange = sheet.getRange.bind(sheet);
    sheet.getRange = (...args) => {
      const range = getRange(...args);
      const setFormat = range.setNumberFormat.bind(range);
      const setValues = range.setValues.bind(range);
      range.setNumberFormat = format => {
        if ((failingStage === 'format_text' && format === '@') || (failingStage === 'format_date' && format === 'dd/MM/yyyy HH:mm:ss') || (failingStage === 'format_amount' && format === '#,##0')) throw new Error(`Cannot set number format on typed column: ${privateText}`);
        return setFormat(format);
      };
      range.setValues = values => { if (failingStage === 'write_values') throw new Error(privateText); return setValues(values); };
      return range;
    };
    const logs = [];
    const values = { TALKSHOW_REGISTRATION_SECRET: ENV.TALKSHOW_REGISTRATION_SECRET, TALKSHOW_SHEET_ID: 'test-sheet', TALKSHOW_SHEET_NAME: 'DangKy' };
    const context = vm.createContext({
      console: { info: text => logs.push(JSON.parse(text)), error: text => logs.push(JSON.parse(text)) },
      ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: text => ({ text, setMimeType() { return this; } }) },
      PropertiesService: { getScriptProperties: () => ({ getProperty: key => values[key] }) },
      SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }), flush() { if (failingStage === 'flush') throw new Error(privateText); } },
      LockService: { getScriptLock: () => lockFixture() },
    });
    vm.runInContext(appScriptSource, context);
    const output = context.doPost({ postData: { contents: JSON.stringify({ secret: ENV.TALKSHOW_REGISTRATION_SECRET, registration: VALID }) } });
    const authenticatedBody = JSON.parse(output.text);
    assert.equal(authenticatedBody.code, 'write_failed');
    assert.equal(authenticatedBody.diagnosticStage, failingStage);
    assert.equal(authenticatedBody.diagnosticErrorKind, failingStage.startsWith('format_') ? 'typed_column_format' : 'unknown_exception');
    assert.equal(logs.length, 1);
    assert.equal(logs[0].stage, failingStage);
    assert.equal(logs[0].code, 'write_failed');
    assert.equal(logs[0].errorKind, failingStage.startsWith('format_') ? 'typed_column_format' : 'unknown_exception');
    assert.ok(logs[0].elapsedMs >= 0);
    const serialized = JSON.stringify({ logs, authenticatedBody });
    for (const sensitive of [ENV.TALKSHOW_REGISTRATION_SECRET, VALID.fullName, VALID.email, VALID.phone, ID, 'Cannot set number format']) assert.equal(serialized.includes(sensitive), false);
    const unauthenticated = JSON.parse(context.doPost({ postData: { contents: JSON.stringify({ secret: 'incorrect-secret', registration: VALID }) } }).text);
    assert.deepEqual(unauthenticated, { ok: false, code: 'unauthorized' });
    assert.equal(logs.at(-1).stage, 'authenticate');
    assert.equal(logs.at(-1).code, 'unauthorized');
    const malformed = JSON.parse(context.doPost({ postData: { contents: '{' } }).text);
    assert.deepEqual(malformed, { ok: false, code: 'write_failed' });
  }
});

for (const succeedsOnRetry of [true, false]) {
  test(succeedsOnRetry ? 'first transport abort retries the identical body and UUID and accepts persisted duplicate acknowledgement' : 'two stalled transport attempts stop within 26 seconds even if fetch ignores abort', async () => {
    const originalSetTimeout = globalThis.setTimeout;
    const originalClearTimeout = globalThis.clearTimeout;
    const originalDateNow = Date.now;
    const originalWarn = console.warn;
    const scheduled = [];
    const forwarded = [];
    const logs = [];
    let clock = NOW;
    Date.now = () => clock;
    globalThis.setTimeout = (callback, delay) => {
      const timer = { callback, delay, cleared: false };
      scheduled.push(timer);
      return timer;
    };
    globalThis.clearTimeout = handle => { if (scheduled.includes(handle)) handle.cleared = true; else originalClearTimeout(handle); };
    console.warn = text => logs.push(JSON.parse(text));
    try {
      const handler = createRegistrationHandler({ env: ENV, now: () => NOW, fetchImpl: async (_url, options) => {
        forwarded.push(options);
        if (succeedsOnRetry && forwarded.length === 2) return json({ ...receipt, duplicate: true });
        // A stalled transport can ignore abort; the explicit deadline must still settle.
        return new Promise(() => {});
      } });
      const pending = handler(request());
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(scheduled[0].delay, 8000);
      clock += scheduled[0].delay;
      scheduled[0].callback();
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(forwarded[0].signal.aborted, true);
      assert.equal(scheduled[1].delay, 18000);
      assert.equal(forwarded.length, 2);
      assert.equal(forwarded[0].body, forwarded[1].body);
      assert.equal(JSON.parse(forwarded[1].body).registration.registrationId, ID);
      if (!succeedsOnRetry) {
        clock += scheduled[1].delay;
        scheduled[1].callback();
      }
      const response = await pending;
      assert.equal(response.status, succeedsOnRetry ? 200 : 502);
      const body = await response.json();
      assert.equal(body.ok, succeedsOnRetry);
      if (succeedsOnRetry) assert.deepEqual(body, { ok: true, registrationId: ID, duplicate: true });
      assert.equal(forwarded.length, 2);
      assert.equal(scheduled.length, 2);
      assert.equal(scheduled.reduce((sum, timer) => sum + timer.delay, 0), 26000);
      assert.ok(scheduled.every(timer => timer.cleared));
      assert.equal(logs[0].timedOut, true);
      assert.equal(logs[0].retrying, true);
      assert.equal(logs[0].attempt, 1);
      if (!succeedsOnRetry) {
        assert.equal(logs[1].retrying, false);
        assert.equal(logs[1].attempt, 2);
        assert.equal(logs[1].elapsedMs, 26000);
      }
    } finally {
      globalThis.setTimeout = originalSetTimeout;
      globalThis.clearTimeout = originalClearTimeout;
      Date.now = originalDateNow;
      console.warn = originalWarn;
    }
  });
}
