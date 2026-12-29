import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, ChevronDown, Copy, LoaderCircle } from 'lucide-react';
import { buildTransferContent, getRegistrationOffer, MAX_TRANSFER_CONTENT_LENGTH, validateRegistration } from '../shared/registration.mjs';
import './registration.css';

const INITIAL_FIELDS = { fullName: '', phone: '', email: '', position: '', industry: '', purpose: '', speakerQuestion: '', source: '', sourceOther: '', website: '' };
const SOURCE_OPTIONS = [['ads', 'Quảng cáo Facebook/Instagram (Ads)'], ['friend', 'Bạn bè giới thiệu'], ['other', 'Mục khác']];
const API_PATH = '/api/talkshow-registration';

function formatMoney(amount) {
  return `${amount.toLocaleString('vi-VN')} VNĐ`;
}

function Field({ name, label, error, help, optional = false, children }) {
  return <div className="bb-reg-field">
    <label htmlFor={`registration-${name}`}>{label}{optional ? <span className="bb-reg-optional"> (không bắt buộc)</span> : <span className="bb-reg-required" aria-hidden="true"> *</span>}</label>
    {children}
    {help && <p id={`registration-${name}-help`} className="bb-reg-help">{help}</p>}
    {error && <p id={`registration-${name}-error`} className="bb-reg-error">{error}</p>}
  </div>;
}

function CopyButton({ value, label }) {
  const [state, setState] = useState('idle');
  useEffect(() => { setState('idle'); }, [value]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('error');
    }
  }
  return <div className="bb-reg-copy-control">
    <button type="button" className="bb-reg-copy" onClick={copy} aria-label={label}>
      {state === 'copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      {state === 'copied' ? 'Đã sao chép' : 'Sao chép'}
    </button>
    <span className={state === 'error' ? 'bb-reg-help' : 'bb-sr-only'} role="status">{state === 'error' ? 'Bạn hãy chọn và sao chép phần nội dung phía trên.' : state === 'copied' ? 'Đã sao chép vào bộ nhớ tạm.' : ''}</span>
  </div>;
}

function PaymentDetails({ offer, fields, PaymentQr }) {
  const transferContent = buildTransferContent(fields.fullName, fields.phone, offer);
  const memoTooLong = transferContent.length > MAX_TRANSFER_CONTENT_LENGTH;
  const qrReady = offer.canPay && transferContent && !memoTooLong;

  return <aside className="bb-reg-payment" aria-labelledby="payment-title">
    <p className="bb-eyebrow">Thông tin đăng ký</p>
    <h3 id="payment-title">{offer.label || 'Cùng Bê chọn buổi phù hợp'}</h3>
    {offer.canPay ? <>
      <p className="bb-reg-total">{formatMoney(offer.amount)}<span>{offer.plan === 'series' ? 'Combo buổi 2-3-4 · 3 buổi' : `Buổi ${offer.session}`}</span></p>
      <div className="bb-reg-payment-rule" />
      <h4>Chuyển khoản cho BTC</h4>
      <p className="bb-reg-help">Bạn vui lòng chuyển khoản giúp BTC thông qua mã QR dưới đây.</p>
      {qrReady && PaymentQr ? <div className="bb-reg-qr"><PaymentQr amount={offer.amount} transferContent={transferContent} /></div> : <p className="bb-reg-qr-help">{memoTooLong ? 'Nội dung chuyển khoản của bạn khá dài. Hãy gửi đăng ký để BTC hỗ trợ nội dung phù hợp trước khi thanh toán.' : 'Điền họ tên và số điện thoại để hiển thị mã QR cùng nội dung chuyển khoản của bạn.'}</p>}
      <dl className="bb-reg-bank">
        <div><dt>Ngân hàng</dt><dd>ACB</dd></div>
        <div><dt>Tên tài khoản</dt><dd>Nguyen Thi Kim Oanh</dd></div>
        <div><dt>Số tài khoản</dt><dd><span className="bb-reg-account">90619958</span><CopyButton value="90619958" label="Sao chép số tài khoản 90619958" /></dd></div>
      </dl>
      <div className="bb-reg-transfer">
        <p className="bb-reg-mini-label">Nội dung chuyển khoản</p>
        {transferContent ? <><p className="bb-reg-memo">{transferContent}</p>{!memoTooLong && <CopyButton value={transferContent} label="Sao chép nội dung chuyển khoản" />}</> : <p className="bb-reg-help">Tên đầy đủ_SĐT_buổi đăng ký<br /><span className="bb-reg-example">NGUYENVANA_01234567_{offer.transferSuffix}</span></p>}
      </div>
      <p className="bb-reg-help bb-reg-check-note">Vui lòng kiểm tra tên người nhận, số tiền và nội dung chuyển khoản trong ứng dụng ngân hàng. BTC sẽ đối soát thanh toán trước khi gửi email xác nhận.</p>
    </> : <>
      <p>{offer.plan === 'group' ? 'Để lại thông tin và buổi bạn quan tâm. BTC sẽ liên hệ xác nhận số lượng thành viên và mức ưu đãi trước khi bạn chuyển khoản.' : offer.session === '05' ? 'Để lại thông tin để nhận hướng dẫn tham dự buổi 05.' : 'Để lại thông tin, Bê Brand sẽ hỗ trợ bạn chọn buổi hoặc hình thức tham gia phù hợp.'}</p>
      <p className="bb-reg-help">Bạn chưa cần chuyển khoản ở bước này.</p>
    </>}
  </aside>;
}

export default function TalkshowRegistration({ selection, onSelectionChange, upcoming = [], PaymentQr }) {
  const [fields, setFields] = useState({ ...INITIAL_FIELDS });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const attempt = useRef(null);
  const submitting = useRef(false);
  const errorSummary = useRef(null);
  const successPanel = useRef(null);
  const editVersion = useRef(0);
  const previousSelection = useRef(`${selection.plan}|${selection.session}`);
  const currentSelection = { plan: selection.plan || 'consultation', session: selection.session || '' };
  const offer = getRegistrationOffer(currentSelection);
  const activeOffer = receipt?.offer || offer;
  const activeFields = receipt?.fields || fields;

  useEffect(() => {
    const next = `${selection.plan}|${selection.session}`;
    if (next !== previousSelection.current) {
      previousSelection.current = next;
      editVersion.current += 1;
      attempt.current = null;
      setReceipt(null);
      setErrors({});
      setSubmitError('');
    }
  }, [selection.plan, selection.session]);

  useEffect(() => {
    if (submitError) errorSummary.current?.focus();
  }, [submitError]);
  useEffect(() => { if (receipt) successPanel.current?.focus(); }, [receipt]);

  function edit(name, value) {
    editVersion.current += 1;
    attempt.current = null;
    setFields(current => ({ ...current, [name]: value, ...(name === 'source' && value !== 'other' ? { sourceOther: '' } : {}) }));
    setErrors(current => { const next = { ...current }; delete next[name]; if (name === 'source' && value !== 'other') delete next.sourceOther; return next; });
    setSubmitError('');
  }

  function inputProps(name, extra = {}) {
    return { id: `registration-${name}`, name, value: fields[name], onChange: event => edit(name, event.target.value), disabled: pending, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `registration-${name}-error` : undefined, ...extra };
  }

  const singleSessionAvailable = upcoming.some(session => session.id === selection.session && session.canRegisterSingle);

  function choosePlan(plan) {
    onSelectionChange({ plan, session: plan === 'series' || (plan === 'single' && !singleSessionAvailable) ? '' : selection.session });
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const registrationId = attempt.current?.registrationId || crypto.randomUUID();
    const payload = { registrationId, ...fields, ...currentSelection };
    const validation = validateRegistration(payload);
    const unavailable = currentSelection.plan === 'single' && !singleSessionAvailable;
    if (!validation.ok || unavailable) {
      setErrors(unavailable
        ? { ...validation.errors, session: 'Vui lòng chọn một buổi đang mở đăng ký vé lẻ.' }
        : validation.errors);
      setSubmitError('Bạn kiểm tra lại các thông tin được đánh dấu bên dưới nhé.');
      return;
    }
    attempt.current = { registrationId };
    submitting.current = true;
    setPending(true);
    setErrors({});
    setSubmitError('');
    const version = editVersion.current;
    const submittedOffer = offer;
    const submittedFields = { ...fields };
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 40000);
    try {
      const response = await fetch(API_PATH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true || result.registrationId !== registrationId) {
        if (version === editVersion.current) {
          setErrors(result?.errors || {});
          setSubmitError(response.status === 429 ? 'Bạn đã gửi nhiều lần trong thời gian ngắn. Vui lòng đợi một phút rồi thử lại.' : 'Chưa thể xác nhận đăng ký đã được lưu. Thông tin bạn điền vẫn được giữ, bạn vui lòng thử gửi lại.');
        }
        return;
      }
      if (version === editVersion.current) setReceipt({ registrationId, fields: submittedFields, offer: submittedOffer });
    } catch {
      if (version === editVersion.current) setSubmitError('Kết nối bị gián đoạn nên chưa thể xác nhận đăng ký. Thông tin bạn điền vẫn được giữ, bạn vui lòng thử gửi lại.');
    } finally {
      window.clearTimeout(timeout);
      submitting.current = false;
      setPending(false);
    }
  }

  function startAnother() {
    editVersion.current += 1;
    attempt.current = null;
    setReceipt(null);
    setFields({ ...INITIAL_FIELDS });
    setErrors({});
    setSubmitError('');
    window.requestAnimationFrame(() => document.getElementById('registration-fullName')?.focus());
  }

  return <section id="dang-ky" className="bb-section bb-registration bb-anchor bb-registration-online" aria-labelledby="registration-title">
    <div className="bb-wrap">
      <div className="bb-section-heading bb-reg-heading">
        <p className="bb-eyebrow">Đăng ký tham gia</p>
        <h2 id="registration-title">Hẹn gặp bạn tại Talkshow.</h2>
        <p>Điền thông tin ngay bên dưới để BTC tiếp nhận đăng ký và gửi thông tin sự kiện đến bạn.</p>
      </div>
      <div className="bb-reg-layout">
        {receipt ? <div className="bb-reg-success" ref={successPanel} tabIndex={-1}>
          <CheckCircle2 size={34} aria-hidden="true" />
          <h3>Bê Brand đã nhận thông tin của bạn!</h3>
          <p>Đăng ký <strong>{receipt.offer.label}</strong> của bạn đã được lưu.</p>
          <p className="bb-reg-receipt-id">Mã đăng ký <span>{receipt.registrationId}</span></p>
          {receipt.offer.canPay && <p>Nếu chưa chuyển khoản, bạn có thể dùng thông tin thanh toán tại đây. BTC sẽ đối soát khoản chuyển khoản của bạn.</p>}
          <p>Email xác nhận sẽ được gửi lại bạn sau 24h. Hẹn gặp bạn ở talkshow nha.</p>
          <p className="bb-reg-help">Email nhận thông tin: <strong>{receipt.fields.email}</strong></p>
          <button type="button" className="bb-button bb-button-outline" onClick={startAnother}>Đăng ký cho người khác</button>
        </div> : <form className="bb-reg-form" onSubmit={submit} noValidate aria-busy={pending}>
          {(submitError || Object.keys(errors).length > 0) && <div className="bb-reg-error-summary" ref={errorSummary} tabIndex={-1} role="alert">
            <strong>{submitError || 'Vui lòng kiểm tra lại thông tin đăng ký.'}</strong>
            {Object.keys(errors).length > 0 && <ul>{Object.entries(errors).map(([field, message]) => <li key={field}><a href={`#registration-${field}`} onClick={event => { event.preventDefault(); document.getElementById(`registration-${field}`)?.focus(); }}>{message}</a></li>)}</ul>}
          </div>}
          <fieldset className="bb-reg-group" disabled={pending}>
            <legend>Hình thức tham gia</legend>
            <div className="bb-reg-fields-grid">
              <Field name="plan" label="Hình thức bạn quan tâm" error={errors.plan}>
                <span className="bb-select-wrap"><select id="registration-plan" name="plan" value={selection.plan} onChange={event => choosePlan(event.target.value)} aria-invalid={Boolean(errors.plan)} aria-describedby={errors.plan ? 'registration-plan-error' : undefined}>
                  <option value="">Mình cần tư vấn thêm</option>
                  <option value="single">Theo buổi lẻ · 299.000đ</option>
                  <option value="series">Combo buổi 2-3-4</option>
                  <option value="group">Theo nhóm</option>
                </select><ChevronDown size={18} aria-hidden="true" /></span>
              </Field>
              {selection.plan !== 'series' && <Field name="session" label="Buổi bạn quan tâm" error={errors.session} optional={selection.plan !== 'single'}>
                <span className="bb-select-wrap"><select id="registration-session" name="session" required={selection.plan === 'single'} value={selection.session} onChange={event => onSelectionChange({ ...selection, session: event.target.value })} aria-invalid={Boolean(errors.session)} aria-describedby={errors.session ? 'registration-session-error' : undefined}>
                  <option value="">{selection.plan === 'single' ? 'Chọn buổi tham dự' : 'Chưa chọn buổi'}</option>
                  {upcoming.filter(session => selection.plan !== 'single' || session.canRegisterSingle).map(session => <option key={session.id} value={session.id}>Buổi {session.id}{session.dateISO ? ` · ${session.dateISO.split('-').reverse().join('/')}` : ' · Nhận thông tin khi công bố'}</option>)}
                </select><ChevronDown size={18} aria-hidden="true" /></span>
              </Field>}
            </div>
          </fieldset>
          <fieldset className="bb-reg-group" disabled={pending}>
            <legend>Thông tin của bạn</legend>
            <p className="bb-reg-help bb-reg-required-note">Các mục có dấu * là bắt buộc.</p>
            <div className="bb-reg-fields-grid bb-reg-personal-grid">
              <Field name="fullName" label="Họ và tên đầy đủ của bạn" error={errors.fullName}><input {...inputProps('fullName', { autoComplete: 'name', maxLength: 100, required: true })} /></Field>
              <Field name="phone" label="Số điện thoại của bạn" error={errors.phone}><input {...inputProps('phone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 24, required: true })} /></Field>
              <div className="bb-reg-field-wide"><Field name="email" label="Email nhận thông tin sự kiện" error={errors.email}><input {...inputProps('email', { type: 'email', autoComplete: 'email', maxLength: 254, required: true })} /></Field></div>
              <Field name="position" label="Vị trí/Chức danh hiện tại của bạn" error={errors.position}><input {...inputProps('position', { autoComplete: 'organization-title', maxLength: 120, required: true })} /></Field>
              <Field name="industry" label="Ngành nghề/Lĩnh vực kinh doanh của Doanh nghiệp" error={errors.industry}><input {...inputProps('industry', { maxLength: 160, required: true })} /></Field>
            </div>
          </fieldset>
          <fieldset className="bb-reg-group" disabled={pending}>
            <legend>Chia sẻ cùng Bê</legend>
            <div className="bb-reg-field-stack">
              <Field name="purpose" label="Mục đích tham dự chính của bạn là gì?" error={errors.purpose}><textarea {...inputProps('purpose', { rows: 3, maxLength: 1500, required: true })} /></Field>
              <Field name="speakerQuestion" label="Câu hỏi hoặc Vấn đề nan giải nhất bạn muốn Speaker giải đáp trực tiếp tại talkshow là gì?" error={errors.speakerQuestion} optional><textarea {...inputProps('speakerQuestion', { rows: 3, maxLength: 2000 })} /></Field>
              <Field name="source" label="Bạn biết đến sự kiện này qua kênh nào?" error={errors.source}>
                <span className="bb-select-wrap"><select {...inputProps('source', { required: true })}><option value="">Chọn kênh bạn biết đến sự kiện</option>{SOURCE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><ChevronDown size={18} aria-hidden="true" /></span>
              </Field>
              {fields.source === 'other' && <Field name="sourceOther" label="Kênh khác" error={errors.sourceOther}><input {...inputProps('sourceOther', { maxLength: 200, required: true })} /></Field>}
            </div>
          </fieldset>
          <div className="bb-reg-honey" aria-hidden="true"><label htmlFor="registration-website">Website</label><input id="registration-website" name="website" value={fields.website} onChange={event => edit('website', event.target.value)} tabIndex={-1} autoComplete="off" /></div>
          <div className="bb-reg-submit-area">
            <p className="bb-reg-help">Vui lòng điền đầy đủ và chính xác thông tin để chúng tôi xác nhận đăng ký qua email cho bạn!</p>
            <button type="submit" className="bb-button bb-reg-submit" disabled={pending}>{pending && <LoaderCircle size={18} className="bb-reg-spinner" aria-hidden="true" />}{pending ? 'Đang gửi đăng ký…' : 'Gửi đăng ký'}</button>
            <p className="bb-reg-help">Thông tin của bạn được dùng để xử lý đăng ký, đối soát thanh toán và gửi thông tin về sự kiện.</p>
            <p className="bb-reg-confirmation-note">Email xác nhận sẽ được gửi lại bạn sau 24h. Hẹn gặp bạn ở talkshow nha.</p>
          </div>
        </form>}
        <PaymentDetails offer={activeOffer} fields={activeFields} PaymentQr={PaymentQr} />
      </div>
    </div>
  </section>;
}
