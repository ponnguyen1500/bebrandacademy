// Bê Brand Academy registration receiver. Deploy with the adjacent manifest.
// Never put secrets or customer records in this source file.
// BEGIN SHARED VALIDATOR (bundled verbatim from shared/registration.mjs)
// Shared by the browser, Netlify Function and the bundled Apps Script validator.
const MAX_TRANSFER_CONTENT_LENGTH = 50;
const REGISTRATION_FIELDS = Object.freeze([
  'registrationId', 'fullName', 'phone', 'email', 'position', 'industry',
  'purpose', 'speakerQuestion', 'source', 'sourceOther', 'plan', 'session', 'website',
]);
const REGISTRATION_LIMITS = Object.freeze({
  fullName: 100, phone: 24, email: 254, position: 120, industry: 160,
  purpose: 1500, speakerQuestion: 2000, sourceOther: 200,
});
const REGISTRATION_SESSION_IDS = Object.freeze(['02', '03', '04']);

function normalizePhone(value) {
  return typeof value === 'string' ? value.replace(/[\s().+-]/g, '') : '';
}

function plainText(value) {
  return typeof value === 'string' ? value.trim().normalize('NFC') : '';
}

function getRegistrationOffer(selection = {}, now = Date.now()) {
  const plan = selection.plan === '' || selection.plan == null ? 'consultation' : selection.plan;
  const session = selection.session == null ? '' : selection.session;
  const result = { valid: false, plan, session, sessionIds: [], label: '', amount: null, transferSuffix: '', canPay: false, error: '' };
  if (!['single', 'series', 'group', 'consultation'].includes(plan)) return { ...result, error: 'Vui lòng chọn hình thức tham gia hợp lệ.' };
  if (!['', '02', '03', '04', '05'].includes(session)) return { ...result, error: 'Vui lòng chọn buổi Talkshow hợp lệ.' };
  if (plan === 'series') {
    // BTC has not specified a sales cutoff; recorded-session rights are handled
    // manually. Do not invent an automatic expiry for this published product.
    return { ...result, valid: true, session: '', sessionIds: ['02', '03', '04'], label: 'Combo buổi 2-3-4', amount: 849000, transferSuffix: 'combo234', canPay: true };
  }
  if (plan === 'single') {
    if (!REGISTRATION_SESSION_IDS.includes(session)) return { ...result, error: 'Vui lòng chọn buổi 02, 03 hoặc 04. Buổi 05 hiện chỉ nhận thông tin tư vấn.' };
    return { ...result, valid: true, sessionIds: [session], label: `Buổi ${session}`, amount: 299000, transferSuffix: `buoi${session}`, canPay: true };
  }
  return { ...result, valid: true, sessionIds: session ? [session] : [], label: plan === 'group' ? 'Theo nhóm' : 'Mình cần tư vấn thêm' };
}

function buildTransferContent(fullName, phone, selection, now = Date.now()) {
  const offer = getRegistrationOffer(selection, now);
  const name = plainText(fullName).replace(/[đĐ]/g, 'D').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const digits = normalizePhone(phone);
  if (!offer.canPay || !name || !/^\d{8,15}$/.test(digits)) return '';
  // Preserve the complete memo; the UI must never silently shorten the name.
  return `${name}_${digits}_${offer.transferSuffix}`;
}

function validateRegistration(raw, now = Date.now()) {
  const errors = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, value: null, errors: { form: 'Thông tin đăng ký không hợp lệ.' } };
  if (Object.keys(raw).some(key => !REGISTRATION_FIELDS.includes(key))) errors.form = 'Thông tin đăng ký chứa trường không được hỗ trợ.';
  const value = {};
  for (const key of REGISTRATION_FIELDS) {
    if (raw[key] != null && typeof raw[key] !== 'string') errors[key] = 'Vui lòng nhập thông tin dạng văn bản.';
    value[key] = plainText(raw[key]);
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.registrationId)) errors.registrationId = 'Mã đăng ký chưa hợp lệ. Vui lòng tải lại trang rồi thử lại.';
  value.registrationId = value.registrationId.toLowerCase();
  const labels = { fullName: 'họ và tên đầy đủ', phone: 'số điện thoại', email: 'email', position: 'vị trí/chức danh', industry: 'ngành nghề/lĩnh vực', purpose: 'mục đích tham dự' };
  for (const [key, label] of Object.entries(labels)) if (!value[key]) errors[key] = `Vui lòng điền ${label}.`;
  for (const [key, limit] of Object.entries(REGISTRATION_LIMITS)) {
    if (value[key].length > limit) errors[key] = `Vui lòng nhập tối đa ${limit} ký tự.`;
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value[key])) errors[key] = 'Thông tin có ký tự không hợp lệ.';
  }
  if (value.fullName.length < 2) errors.fullName = 'Vui lòng điền họ và tên đầy đủ.';
  if (/[^\d\s().+-]/.test(value.phone)) errors.phone = 'Số điện thoại chỉ gồm chữ số và ký tự định dạng thông thường.';
  value.phone = normalizePhone(value.phone);
  if (!/^\d{8,15}$/.test(value.phone)) errors.phone = 'Vui lòng nhập số điện thoại từ 8 đến 15 chữ số.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) errors.email = 'Vui lòng nhập email hợp lệ để nhận thông tin sự kiện.';
  if (!['ads', 'friend', 'other'].includes(value.source)) errors.source = 'Vui lòng chọn kênh bạn biết đến sự kiện.';
  if (value.source === 'other' && !value.sourceOther) errors.sourceOther = 'Vui lòng cho biết kênh khác.';
  if (value.source !== 'other') value.sourceOther = '';
  if (value.website) errors.website = 'Không thể gửi đăng ký. Vui lòng thử lại.';
  value.offer = getRegistrationOffer(value, now);
  if (!value.offer.valid) errors[value.plan === 'single' ? 'session' : 'plan'] = value.offer.error;
  value.plan = value.offer.plan;
  value.session = value.offer.session;
  value.transferContent = buildTransferContent(value.fullName, value.phone, value, now);
  return { ok: Object.keys(errors).length === 0, value, errors };
}
// END SHARED VALIDATOR

const REGISTRATION_HEADERS = [
  'Mã đăng ký', 'Thời gian đăng ký (UTC+7)', 'Gói đăng ký', 'Buổi đăng ký',
  'Số tiền dự kiến (VNĐ)', 'Họ và tên', 'Số điện thoại', 'Email',
  'Vị trí/Chức danh', 'Ngành nghề/Lĩnh vực', 'Mục đích tham dự',
  'Câu hỏi dành cho Speaker', 'Kênh biết đến', 'Kênh khác',
  'Nội dung chuyển khoản', 'Trạng thái thanh toán', 'Trạng thái xử lý',
  'Email xác nhận', 'Ghi chú BTC'
];

function jsonOutput_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function diagnosticExceptionKind_(error) {
  // Inspect messages only for classification. Never return/log the raw message.
  var message = error && typeof error.message === 'string' ? error.message : '';
  if (/(?:number\s*format|định dạng số).*(?:column|cột)|typed\s+column|cột\s+có\s+kiểu|select.*(?:single|one)\s+column|chỉ chọn.*một\s+cột\s+duy\s+nhất/i.test(message)) return 'typed_column_format';
  if (/permission|access denied|not have access|authorization|quyền/i.test(message)) return 'permission_denied';
  if (/not found|does not exist|unable to open|cannot find|không tìm thấy/i.test(message)) return 'sheet_not_found';
  if (/invalid.*value|data validation|does not match.*column/i.test(message)) return 'invalid_cell_value';
  if (/quota|too many|limit exceeded/i.test(message)) return 'service_limit';
  if (error && error.name === 'SyntaxError') return 'invalid_json';
  return 'unknown_exception';
}

function logRegistrationDiagnostic_(diagnostic, code, errorKind) {
  var stages = ['read_body', 'parse_body', 'load_configuration', 'authenticate', 'validate', 'open_sheet', 'acquire_lock', 'read_headers', 'read_existing', 'duplicate_check', 'expand_rows', 'format_text', 'write_values', 'format_date', 'format_amount', 'flush'];
  var codes = ['saved', 'duplicate', 'invalid_body', 'unauthorized', 'validation_failed', 'unavailable', 'busy', 'schema_mismatch', 'id_conflict', 'write_failed'];
  var kinds = ['typed_column_format', 'permission_denied', 'sheet_not_found', 'invalid_cell_value', 'service_limit', 'invalid_json', 'unknown_exception'];
  var entry = {
    event: 'talkshow_registration_receiver',
    stage: stages.indexOf(diagnostic.stage) !== -1 ? diagnostic.stage : 'unknown',
    code: codes.indexOf(code) !== -1 ? code : 'unknown',
    elapsedMs: Math.max(0, Date.now() - diagnostic.started)
  };
  if (kinds.indexOf(errorKind) !== -1) entry.errorKind = errorKind;
  if (code === 'write_failed') console.error(JSON.stringify(entry));
  else console.info(JSON.stringify(entry));
  return entry;
}

function diagnosticResponse_(result, diagnostic, errorKind) {
  var safe = logRegistrationDiagnostic_(diagnostic, result.ok === true ? (result.duplicate ? 'duplicate' : 'saved') : result.code, errorKind);
  if (diagnostic.authenticated === true && result.ok !== true) {
    result = Object.assign({}, result, { diagnosticStage: safe.stage });
    if (safe.errorKind) result.diagnosticErrorKind = safe.errorKind;
  }
  return jsonOutput_(result);
}

function doGet() {
  // Public health metadata only. No Sheet IDs, contact data, receipts or secrets.
  return jsonOutput_({ ok: true, service: 'be-brand-talkshow-registration', version: 1 });
}

function constantTimeToken_(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string') return false;
  var difference = actual.length ^ expected.length;
  // Fixed loop bound; secrets must have 32–200 URL-safe characters.
  for (var i = 0; i < 200; i++) difference |= (actual.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  return difference === 0 && /^[A-Za-z0-9_-]{32,200}$/.test(expected);
}

function safeSheetText_(value) {
  var text = String(value == null ? '' : value);
  // Escaping formula-like prefixes is required even on a plain-text cell.
  return /^[=+\-@']/.test(text) ? "'" + text : text;
}

function equivalentCell_(stored, expected) {
  if (expected === '' && (stored === '' || stored == null)) return true;
  if (typeof expected === 'number') return Number(stored) === expected;
  var text = String(stored == null ? '' : stored);
  var source = String(expected);
  // Sheets may expose the apostrophe escape or strip it when reading values.
  return text === source || text === safeSheetText_(source);
}

function rowForRegistration_(data, timestamp) {
  var sourceLabels = { ads: 'Quảng cáo Facebook/Instagram (Ads)', friend: 'Bạn bè giới thiệu', other: 'Mục khác' };
  return [
    data.registrationId, timestamp, data.offer.label, data.offer.sessionIds.join(', '),
    data.offer.amount == null ? '' : data.offer.amount, data.fullName, data.phone,
    data.email, data.position, data.industry, data.purpose, data.speakerQuestion,
    sourceLabels[data.source], data.sourceOther, data.transferContent,
    data.offer.canPay ? 'Chờ đối soát' : '', 'Mới', 'Chưa gửi', ''
  ];
}

function sameRegistration_(stored, expected) {
  // Timestamp and the four BTC-managed columns are intentionally not compared.
  var indices = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  return indices.every(function (index) { return equivalentCell_(stored[index], expected[index]); });
}

function persistRegistration_(data, sheet, lock, timestamp, diagnostic) {
  diagnostic = diagnostic || { stage: 'acquire_lock', started: Date.now() };
  diagnostic.stage = 'acquire_lock';
  if (!lock.tryLock(10000)) return { ok: false, code: 'busy' };
  try {
    diagnostic.stage = 'read_headers';
    var headers = sheet.getRange(1, 1, 1, REGISTRATION_HEADERS.length).getValues()[0];
    if (!REGISTRATION_HEADERS.every(function (value, index) { return headers[index] === value; })) return { ok: false, code: 'schema_mismatch' };
    var expected = rowForRegistration_(data, timestamp);
    // Native Tables can include hundreds of empty rows. Find the final UUID in
    // column A, rather than interpreting the table's formatted extent as data.
    diagnostic.stage = 'read_existing';
    var capacity = sheet.getMaxRows();
    var ids = sheet.getRange(1, 1, capacity, 1).getValues();
    var lastRow = 1;
    for (var last = ids.length - 1; last > 0; last--) {
      if (String(ids[last][0]).trim() !== '') { lastRow = last + 1; break; }
    }
    if (lastRow > 1) {
      // Search every existing registration, not just the last row or a cache.
      for (var i = 1; i < lastRow; i++) {
        if (String(ids[i][0]).toLowerCase() !== data.registrationId) continue;
        diagnostic.stage = 'duplicate_check';
        var stored = sheet.getRange(i + 1, 1, 1, REGISTRATION_HEADERS.length).getValues()[0];
        if (!sameRegistration_(stored, expected)) return { ok: false, code: 'id_conflict' };
        return { ok: true, persisted: true, registrationId: data.registrationId, duplicate: true };
      }
    }
    if (lastRow >= capacity) { diagnostic.stage = 'expand_rows'; sheet.insertRowsAfter(capacity, 100); }
    var target = sheet.getRange(lastRow + 1, 1, 1, REGISTRATION_HEADERS.length);
    // Respect the native Table's DATE_TIME and NUMBER columns. Phone, UUID and
    // prose explicitly remain text, preserving leading zeroes in telephone data.
    diagnostic.stage = 'format_text';
    // Native Tables require column-format operations to target one column.
    [1, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].forEach(function (column) {
      sheet.getRange(lastRow + 1, column, 1, 1).setNumberFormat('@');
    });
    var storedValues = expected.map(function (value) {
      return typeof value === 'number' || Object.prototype.toString.call(value) === '[object Date]' ? value : safeSheetText_(value);
    });
    diagnostic.stage = 'write_values';
    target.setValues([storedValues]);
    diagnostic.stage = 'format_date';
    sheet.getRange(lastRow + 1, 2, 1, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    diagnostic.stage = 'format_amount';
    sheet.getRange(lastRow + 1, 5, 1, 1).setNumberFormat('#,##0');
    diagnostic.stage = 'flush';
    SpreadsheetApp.flush();
    return { ok: true, persisted: true, registrationId: data.registrationId, duplicate: false };
  } finally { lock.releaseLock(); }
}

function doPost(e) {
  var diagnostic = { stage: 'read_body', started: Date.now() };
  try {
    var body = e && e.postData && e.postData.contents;
    if (typeof body !== 'string' || body.length > 32768) return diagnosticResponse_({ ok: false, code: 'invalid_body' }, diagnostic);
    diagnostic.stage = 'parse_body';
    var input = JSON.parse(body);
    diagnostic.stage = 'load_configuration';
    var properties = PropertiesService.getScriptProperties();
    diagnostic.stage = 'authenticate';
    if (!input || !constantTimeToken_(input.secret, properties.getProperty('TALKSHOW_REGISTRATION_SECRET'))) return diagnosticResponse_({ ok: false, code: 'unauthorized' }, diagnostic);
    diagnostic.authenticated = true;
    diagnostic.stage = 'validate';
    var checked = validateRegistration(input.registration, Date.now());
    if (!checked.ok) return diagnosticResponse_({ ok: false, code: 'validation_failed' }, diagnostic);
    diagnostic.stage = 'load_configuration';
    var spreadsheetId = properties.getProperty('TALKSHOW_SHEET_ID');
    var sheetName = properties.getProperty('TALKSHOW_SHEET_NAME') || 'DangKy';
    if (!spreadsheetId) return diagnosticResponse_({ ok: false, code: 'unavailable' }, diagnostic);
    diagnostic.stage = 'open_sheet';
    var sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName);
    if (!sheet) return diagnosticResponse_({ ok: false, code: 'unavailable' }, diagnostic);
    var timestamp = new Date();
    return diagnosticResponse_(persistRegistration_(checked.value, sheet, LockService.getScriptLock(), timestamp, diagnostic), diagnostic);
  } catch (error) {
    // Deliberately return no stack, contact details, raw payload or token.
    return diagnosticResponse_({ ok: false, code: 'write_failed' }, diagnostic, diagnosticExceptionKind_(error));
  }
}
