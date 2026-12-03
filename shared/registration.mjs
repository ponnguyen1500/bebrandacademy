// Shared by the browser, Netlify Function and the bundled Apps Script validator.
export const MAX_TRANSFER_CONTENT_LENGTH = 50;
export const REGISTRATION_FIELDS = Object.freeze([
  'registrationId', 'fullName', 'phone', 'email', 'position', 'industry',
  'purpose', 'speakerQuestion', 'source', 'sourceOther', 'plan', 'session', 'website',
]);
export const REGISTRATION_LIMITS = Object.freeze({
  fullName: 100, phone: 24, email: 254, position: 120, industry: 160,
  purpose: 1500, speakerQuestion: 2000, sourceOther: 200,
});
export const REGISTRATION_SESSION_IDS = Object.freeze(['02', '03', '04']);

export function normalizePhone(value) {
  return typeof value === 'string' ? value.replace(/[\s().+-]/g, '') : '';
}

function plainText(value) {
  return typeof value === 'string' ? value.trim().normalize('NFC') : '';
}

export function getRegistrationOffer(selection = {}, now = Date.now()) {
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

export function buildTransferContent(fullName, phone, selection, now = Date.now()) {
  const offer = getRegistrationOffer(selection, now);
  const name = plainText(fullName).replace(/[đĐ]/g, 'D').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const digits = normalizePhone(phone);
  if (!offer.canPay || !name || !/^\d{8,15}$/.test(digits)) return '';
  // Preserve the complete memo; the UI must never silently shorten the name.
  return `${name}_${digits}_${offer.transferSuffix}`;
}

export function validateRegistration(raw, now = Date.now()) {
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
