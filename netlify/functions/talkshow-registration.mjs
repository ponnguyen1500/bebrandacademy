import { REGISTRATION_FIELDS, validateRegistration } from '../../shared/registration.mjs';

const ENDPOINT_PATH = '/api/talkshow-registration';
const MAX_BODY_BYTES = 32768;
// Apps Script can persist before its redirected response reaches the caller.
// Reuse its idempotency key, with headroom under the observed 30s runtime limit.
const UPSTREAM_ATTEMPT_TIMEOUTS_MS = [8000, 18000];
const UPSTREAM_TOTAL_TIMEOUT_MS = 26000;

function reply(status, body) {
  return new Response(JSON.stringify(body), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', ...(status === 405 ? { Allow: 'POST' } : {}),
  } });
}

function allowedOrigins(env) {
  const origins = new Set(['https://bebrandacademy.com', 'https://www.bebrandacademy.com']);
  for (const raw of [env.URL, ...(env.TALKSHOW_ALLOWED_ORIGINS || '').split(',')]) {
    if (!raw) continue;
    try { const url = new URL(raw.trim()); if (url.protocol === 'https:') origins.add(url.origin); } catch { /* Invalid configured origins are not trusted. */ }
  }
  return origins;
}

async function boundedText(stream, limit) {
  if (!stream) return '';
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); throw new Error('body_too_large'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder('utf-8', { fatal: true }).decode(joined);
}

function configuredEndpoint(env) {
  try {
    const url = new URL(env.TALKSHOW_APPS_SCRIPT_URL);
    if (url.protocol !== 'https:' || url.hostname !== 'script.google.com' || !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) || url.search || url.hash) return null;
    if (!/^[A-Za-z0-9_-]{32,200}$/.test(env.TALKSHOW_REGISTRATION_SECRET || '')) return null;
    return url.href;
  } catch { return null; }
}

// Dependency injection is for local tests only. Production uses native fetch and runtime secrets.
export function createRegistrationHandler({ env = process.env, fetchImpl = fetch, now = () => Date.now() } = {}) {
  return async function handleRegistration(request) {
    if (new URL(request.url).pathname !== ENDPOINT_PATH) return reply(404, { ok: false, error: 'Không tìm thấy chức năng đăng ký.' });
    if (request.method !== 'POST') return reply(405, { ok: false, error: 'Phương thức không được hỗ trợ.' });
    if (!allowedOrigins(env).has(request.headers.get('origin'))) return reply(403, { ok: false, error: 'Vui lòng gửi đăng ký trực tiếp trên website Bê Brand.' });
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return reply(415, { ok: false, error: 'Định dạng đăng ký không được hỗ trợ.' });
    const statedLength = Number(request.headers.get('content-length') || 0);
    if (statedLength > MAX_BODY_BYTES) return reply(413, { ok: false, error: 'Nội dung đăng ký quá dài. Vui lòng rút gọn và thử lại.' });
    let raw;
    try { raw = JSON.parse(await boundedText(request.body, MAX_BODY_BYTES)); }
    catch (error) { return reply(error.message === 'body_too_large' ? 413 : 400, { ok: false, error: 'Không đọc được thông tin đăng ký. Vui lòng thử lại.' }); }
    const checked = validateRegistration(raw, now());
    if (!checked.ok) return reply(400, { ok: false, error: 'Vui lòng kiểm tra các thông tin được đánh dấu.', errors: checked.errors });
    const endpoint = configuredEndpoint(env);
    if (!endpoint) return reply(503, { ok: false, error: 'Đăng ký đang tạm gián đoạn. Thông tin của bạn chưa được gửi; vui lòng thử lại sau.' });
    const registration = Object.fromEntries(REGISTRATION_FIELDS.map(key => [key, checked.value[key]]));
    const serializedBody = JSON.stringify({ secret: env.TALKSHOW_REGISTRATION_SECRET, registration });
    const started = Date.now();
    for (let attempt = 0; attempt < UPSTREAM_ATTEMPT_TIMEOUTS_MS.length; attempt++) {
      const timeoutMs = Math.min(UPSTREAM_ATTEMPT_TIMEOUTS_MS[attempt], UPSTREAM_TOTAL_TIMEOUT_MS - (Date.now() - started));
      if (timeoutMs <= 0) break;
      const controller = new AbortController();
      const diagnostic = { event: 'talkshow_registration_backend', attempt: attempt + 1, stage: 'upstream_fetch', upstreamStatus: null, responseHost: null, receiverCode: null, receiverStage: null, receiverErrorKind: null };
      let timer;
      const deadline = new Promise((_resolve, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new DOMException('Upstream deadline exceeded', 'TimeoutError'));
        }, timeoutMs);
      });
      try {
        // The explicit race also settles if a transport stalls while aborting.
        return await Promise.race([deadline, (async () => {
          const upstream = await fetchImpl(endpoint, {
            method: 'POST', redirect: 'follow', signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: serializedBody,
          });
          diagnostic.upstreamStatus = upstream.status;
          try {
            const host = new URL(upstream.url).hostname;
            diagnostic.responseHost = ['script.google.com', 'script.googleusercontent.com', 'accounts.google.com'].includes(host) ? host : 'other';
          } catch { diagnostic.responseHost = 'unavailable'; }
          diagnostic.stage = 'upstream_status';
          if (!upstream.ok) throw new Error('upstream_rejected');
          diagnostic.stage = 'upstream_body';
          const receiptText = await boundedText(upstream.body, 4096);
          diagnostic.stage = 'receipt_json';
          const receipt = JSON.parse(receiptText);
          diagnostic.stage = 'receipt_validation';
          const knownCodes = ['invalid_body', 'unauthorized', 'validation_failed', 'unavailable', 'busy', 'schema_mismatch', 'id_conflict', 'write_failed'];
          if (knownCodes.includes(receipt?.code)) diagnostic.receiverCode = receipt.code;
          const knownStages = ['read_body', 'parse_body', 'load_configuration', 'authenticate', 'validate', 'open_sheet', 'acquire_lock', 'read_headers', 'read_existing', 'duplicate_check', 'expand_rows', 'format_text', 'write_values', 'format_date', 'format_amount', 'flush', 'unknown'];
          const knownKinds = ['typed_column_format', 'permission_denied', 'sheet_not_found', 'invalid_cell_value', 'service_limit', 'invalid_json', 'unknown_exception'];
          if (knownStages.includes(receipt?.diagnosticStage)) diagnostic.receiverStage = receipt.diagnosticStage;
          if (knownKinds.includes(receipt?.diagnosticErrorKind)) diagnostic.receiverErrorKind = receipt.diagnosticErrorKind;
          if (receipt?.ok !== true || receipt.persisted !== true || receipt.registrationId !== registration.registrationId || typeof receipt.duplicate !== 'boolean') {
            if (receipt?.code === 'id_conflict') return reply(409, { ok: false, error: 'Thông tin đã thay đổi so với lần gửi trước. Vui lòng kiểm tra và gửi lại đăng ký.' });
            throw new Error('unconfirmed_write');
          }
          return reply(200, { ok: true, registrationId: receipt.registrationId, duplicate: receipt.duplicate });
        })()]);
      } catch (error) {
        // Only fixed stage/code labels, status, allowlisted host and elapsed time.
        // Never log payloads, contact details, full URLs, response text, exceptions'
        // messages/stacks, registration IDs or the shared secret.
        const errorType = ['AbortError', 'TimeoutError', 'TypeError', 'SyntaxError', 'Error'].includes(error?.name) ? error.name : 'Error';
        const transportFailure = diagnostic.stage === 'upstream_fetch' || (diagnostic.stage === 'upstream_body' && (controller.signal.aborted || errorType === 'AbortError' || errorType === 'TimeoutError'));
        const retrying = transportFailure && attempt + 1 < UPSTREAM_ATTEMPT_TIMEOUTS_MS.length && Date.now() - started < UPSTREAM_TOTAL_TIMEOUT_MS;
        console.warn(JSON.stringify({ ...diagnostic, errorType, timedOut: controller.signal.aborted, retrying, elapsedMs: Date.now() - started }));
        if (!retrying) break;
      } finally { clearTimeout(timer); }
    }
    return reply(502, { ok: false, error: 'Chưa nhận được xác nhận lưu đăng ký. Vui lòng thử gửi lại; hệ thống sẽ tránh lưu trùng lần gửi này.' });
  };
}

export default createRegistrationHandler();

// Netlify supports these code-based rate limits on all plans. The custom path
// is mandatory for rate limiting; the handler rejects the default function URL.
export const config = {
  path: '/api/talkshow-registration',
  rateLimit: { action: 'rate_limit', windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
