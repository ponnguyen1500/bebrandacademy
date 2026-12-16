import { useEffect, useState } from 'react';
import { Menu, X, Moon, Sun, ChevronDown, CalendarDays, Clock3, Video, MapPin, ArrowLeft, ArrowRight } from 'lucide-react';
import { talkshowContent as content } from './talkshowContent.js';
import { sectionHref } from './talkshowRouting.js';
import './talkshow.css';
import TalkshowRegistration from './TalkshowRegistration.jsx';
import PaymentQr from './PaymentQr.jsx';

const FACEBOOK = 'https://www.facebook.com/BEBrand.branding?locale=vi_VN';
const navigation = [['doi-tuong', 'Dành cho ai'], ['lo-trinh', 'Lịch Talkshow'], ['quyen-loi', 'Quyền lợi'], ['bang-gia', 'Bảng giá']];

function formatDate(date) {
  if (!date) return 'Lịch sẽ được công bố sau';
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

function scheduleState(session) {
  if (session.sourceStatus === 'past') return 'past';
  if (!session.dateISO) return 'tba';
  const end = Date.parse(`${session.dateISO}T${session.endTime}:00+07:00`);
  return Date.now() > end ? 'elapsed' : 'upcoming';
}

function SectionLink({ section = 'tong-quan', onNavigate, onSelect, children, ...props }) {
  return <a {...props} href={sectionHref(section)} onClick={event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onSelect?.();
    onNavigate(section);
  }}>{children}</a>;
}

function TalkshowImage({ image, priority = false }) {
  return <a className="bb-talkshow-image" href={image.src} target="_blank" rel="noopener noreferrer" aria-label={`Xem ${image.label} kích thước đầy đủ (mở tab mới)`}>
    <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" />
  </a>;
}

// Render only the source's exact emphasis phrases; no HTML from the source documents.
function TalkshowCopy({ text, highlights = [] }) {
  const matches = highlights.map(phrase => ({ phrase, start: text.indexOf(phrase) }))
    .filter(match => match.start >= 0).sort((a, b) => a.start - b.start);
  const parts = [];
  let cursor = 0;
  for (const { phrase, start } of matches) {
    if (start < cursor) continue;
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(<strong className="bb-copy-keyword" key={start}>{phrase}</strong>);
    cursor = start + phrase.length;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <span className="bb-copy">{parts}</span>;
}

function RecapGallery({ sessionId, images }) {
  const [index, setIndex] = useState(0);
  const image = images[index] || images[0];
  if (!image) return null;
  const imageId = `talkshow-recap-image-${sessionId}`;
  const multiple = images.length > 1;
  const move = direction => setIndex(current => (current + direction + images.length) % images.length);
  return <div className="bb-recap-gallery" role="region" aria-label={`Hình ảnh recap buổi Talkshow ${sessionId}`} aria-roledescription={multiple ? 'bộ sưu tập ảnh' : undefined}>
    <div className="bb-gallery-stage">
      <div className="bb-gallery-frame" id={imageId} role="group" aria-label={`Ảnh ${index + 1} / ${images.length}`}>
        {image.src ? <TalkshowImage image={image} /> : <div className="bb-gallery-placeholder" role="img" aria-label={`${image.label} — chờ cập nhật`}>
          <span>{image.label}</span><small>Chờ cập nhật · {image.ratio}</small>
        </div>}
      </div>
      {multiple && <>
        <button type="button" className="bb-gallery-button bb-gallery-prev" aria-label={`Xem ảnh recap trước của buổi ${sessionId}`} aria-controls={imageId} onClick={() => move(-1)}><ArrowLeft size={20} aria-hidden="true" /></button>
        <button type="button" className="bb-gallery-button bb-gallery-next" aria-label={`Xem ảnh recap tiếp theo của buổi ${sessionId}`} aria-controls={imageId} onClick={() => move(1)}><ArrowRight size={20} aria-hidden="true" /></button>
      </>}
    </div>
    {multiple && <div className="bb-gallery-dots" role="group" aria-label={`Chọn ảnh recap buổi ${sessionId}`}>
      {images.map((item, imageIndex) => <button type="button" key={item.id || item.src || imageIndex} className="bb-gallery-dot" aria-label={`Xem ảnh recap ${imageIndex + 1} / ${images.length} của buổi ${sessionId}`} aria-controls={imageId} aria-current={imageIndex === index ? 'true' : undefined} onClick={() => setIndex(imageIndex)} />)}
    </div>}
    <span className="bb-sr-only" role="status" aria-live="polite" aria-atomic="true">Buổi {sessionId} · Ảnh {index + 1} / {images.length}{!image.src && ' — chờ cập nhật'}</span>
  </div>;
}

function SessionMeta({ session }) {
  return <div className="bb-session-meta">
    <span><CalendarDays size={17} aria-hidden="true" /><time dateTime={session.dateISO || undefined}>{formatDate(session.dateISO)}</time></span>
    {session.startTime && <span><Clock3 size={17} aria-hidden="true" />{session.startTime}–{session.endTime}</span>}
    <span>{session.format === 'hybrid' || session.mode === 'Offline' ? <MapPin size={17} aria-hidden="true" /> : <Video size={17} aria-hidden="true" />}{session.mode}</span>
  </div>;
}

export default function TalkshowPage({ activeSection, onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [selection, setSelection] = useState({ plan: '', session: '' });
  const upcoming = content.sessions.filter(session => ['upcoming', 'tba'].includes(scheduleState(session)));
  const elapsed = content.sessions.filter(session => scheduleState(session) === 'elapsed');

  useEffect(() => setMenuOpen(false), [activeSection]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = event => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);

  const go = section => { setMenuOpen(false); onNavigate(section); };
  const selectPlan = plan => setSelection(current => ({ plan, session: plan === 'series' || (plan === 'single' && !upcoming.some(session => session.id === current.session && session.sourceStatus !== 'tba')) ? '' : current.session }));
  const registerFor = session => setSelection({ plan: session.sourceStatus === 'tba' ? '' : 'single', session: session.id });

  return <div className={`talkshow-site${dark ? ' bb-theme-dark' : ''}`}>
    <a className="bb-skip" href={sectionHref('tong-quan')} onClick={event => {
      event.preventDefault(); go('tong-quan'); document.getElementById('talkshow-main')?.focus({ preventScroll: true });
    }}>Đến nội dung chính</a>

    <header className="bb-header">
      <div className="bb-wrap bb-header-inner">
        <SectionLink onNavigate={go} aria-label="Bê Brand Academy — Talkshow 5 buổi" className="bb-brand">
          <img src="/logos/logo-light.svg" alt="Bê Brand" className="bb-logo" width="42" height="64" />
        </SectionLink>
        <nav id="talkshow-navigation" className={menuOpen ? 'bb-navigation is-open' : 'bb-navigation'} aria-label="Điều hướng Talkshow">
          {navigation.map(([id, label]) => <SectionLink key={id} section={id} onNavigate={go} aria-current={activeSection === id ? 'location' : undefined}>{label}</SectionLink>)}
        </nav>
        <div className="bb-header-actions">
          <button type="button" className="bb-theme-button" aria-label={dark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'} aria-pressed={dark} onClick={() => setDark(value => !value)}>{dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}</button>
          <SectionLink className="bb-button bb-header-cta" section="dang-ky" onNavigate={go}>Đăng ký</SectionLink>
          <button type="button" className="bb-menu-button" aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'} aria-controls="talkshow-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}</button>
        </div>
      </div>
    </header>

    <main id="talkshow-main" tabIndex={-1}>
      <section id="tong-quan" className="bb-hero bb-anchor" aria-labelledby="talkshow-title">
        <div className="bb-wrap">
          <div className="bb-hero-grid">
            <div>
              <p className="bb-eyebrow">{content.series.kicker}</p>
              <h1 id="talkshow-title">Branding &amp;<br />Performance<br /><span>Foundation</span></h1>
              <p className="bb-hero-intro bb-editorial"><TalkshowCopy text={content.series.introduction[1]} highlights={content.series.highlights.introduction[1]} /></p>
              <div className="bb-actions">
                <SectionLink className="bb-button" section="dang-ky" onNavigate={go}>Đăng ký tham gia</SectionLink>
                <SectionLink className="bb-text-link" section="lo-trinh" onNavigate={go}>Xem lịch 5 buổi</SectionLink>
              </div>
            </div>
            <TalkshowImage image={content.series.image} priority />
          </div>
          <dl className="bb-overview">
            <div><dt>Hành trình</dt><dd>05 buổi Talkshow</dd></div>
            <div><dt>Hình thức</dt><dd>{content.series.formatLabel}</dd></div>
            <div><dt>Diễn giả</dt><dd>Ni Nguyễn &amp; Bảo Nhân</dd></div>
          </dl>
          <p className="bb-context bb-editorial"><TalkshowCopy text={content.series.introduction[0]} highlights={content.series.highlights.introduction[0]} /></p>
        </div>
      </section>

      <section id="doi-tuong" className="bb-section bb-audience-section bb-anchor" aria-labelledby="audience-title">
        <div className="bb-section-band">
          <div className="bb-wrap">
            <div className="bb-section-heading"><p className="bb-eyebrow">Đối tượng tham dự</p><h2 id="audience-title">Chuỗi Talkshow dành cho ai?</h2></div>
          </div>
        </div>
        <div className="bb-wrap">
          <div className="bb-audience-grid">
            {content.audience.map(group => <article className="bb-audience" key={group.id}>
              <h3>{group.title}</h3><p className="bb-editorial"><TalkshowCopy text={group.needs} highlights={group.highlights.needs} /></p>
              <div className="bb-audience-reason"><h4>Vì sao nên tham gia?</h4><p className="bb-editorial"><TalkshowCopy text={group.reason} highlights={group.highlights.reason} /></p></div>
            </article>)}
          </div>
        </div>
      </section>

      <section id="lo-trinh" className="bb-section bb-anchor" aria-labelledby="schedule-title">
        <div className="bb-wrap">
          <div className="bb-section-heading"><p className="bb-eyebrow">Chuỗi Talkshow 5 buổi</p><h2 id="schedule-title">Lịch chương trình</h2><p className="bb-muted">Thời gian theo giờ Việt Nam (UTC+7).</p></div>
          <div id="sap-dien-ra" className="bb-anchor">
            <h3 className="bb-subheading">Chương trình sắp diễn ra</h3>
            <div className="bb-session-list">
              {upcoming.map(session => <article key={session.id} className="bb-session">
                <div className={`bb-session-poster${session.poster ? '' : ' is-placeholder'}`} role={session.poster ? undefined : 'img'} aria-label={session.poster ? undefined : `Ảnh poster buổi ${session.id} — chờ cập nhật`}>
                  {session.poster ? <TalkshowImage image={session.poster} /> : <span className="bb-placeholder-label">Ảnh poster<small>1:1</small></span>}
                </div>
                <div className="bb-session-number"><span>Buổi</span>{session.id}</div>
                <div className="bb-session-content">
                  <span className="bb-status">{session.sourceStatus === 'tba' ? 'Sẽ công bố lịch' : 'Sắp diễn ra'}</span>
                  <h4>{session.title}</h4>
                  <SessionMeta session={session} />
                  <p className="bb-speakers"><strong>Diễn giả:</strong> {session.speakers.join(' & ')}{session.guestNote && <> cùng {session.guestNote}</>}</p>
                </div>
                <SectionLink className="bb-button bb-button-outline" section="dang-ky" onNavigate={go} onSelect={() => registerFor(session)} aria-label={`${session.sourceStatus === 'tba' ? 'Nhận thông tin' : 'Đăng ký'} buổi ${session.id}`}>{session.sourceStatus === 'tba' ? 'Nhận thông tin' : 'Đăng ký buổi này'}</SectionLink>
              </article>)}
              {!upcoming.length && <p>Lịch chương trình tiếp theo sẽ được công bố tại đây.</p>}
            </div>
          </div>
          <div id="da-dien-ra" className="bb-recap bb-anchor">
            <h3 className="bb-subheading">Chương trình đã diễn ra</h3>
            {content.recaps.map(recap => {
              const session = content.sessions.find(item => item.id === recap.sessionId);
              if (!session) return null;
              return <div className="bb-recap-grid" key={session.id}>
                <RecapGallery sessionId={session.id} images={recap.images} />
                <article>
                  <p className="bb-eyebrow">Buổi {session.id} · Đã diễn ra</p>
                  <h4>{session.title}</h4>
                  <SessionMeta session={session} />
                  <p className="bb-speakers"><strong>Diễn giả:</strong> {session.speakers.join(' & ')}</p>
                  {recap.paragraphs.map((paragraph, index) => <p className="bb-editorial" key={index}><TalkshowCopy text={paragraph} highlights={recap.highlights.paragraphs[index]} /></p>)}
                </article>
              </div>;
            })}
            {elapsed.length > 0 && <div className="bb-elapsed"><h4>Lịch đã qua</h4>{elapsed.map(session => <article key={session.id}><h5>Buổi {session.id} · {session.title}</h5><SessionMeta session={session} /></article>)}</div>}
          </div>
        </div>
      </section>

      <section id="quyen-loi" className="bb-section bb-benefits bb-anchor" aria-labelledby="benefits-title">
        <div className="bb-wrap">
          <div className="bb-section-heading"><p className="bb-eyebrow">Quyền lợi khi tham gia</p><h2 id="benefits-title">Kiến thức để tiếp tục ứng dụng</h2></div>
          <div className="bb-benefit-grid">{content.benefits.map(benefit => <article key={benefit.id}><h3>{benefit.title}</h3>{benefit.paragraphs.map((paragraph, index) => <p className="bb-editorial" key={index}><TalkshowCopy text={paragraph} highlights={benefit.highlights.paragraphs[index]} /></p>)}</article>)}</div>
        </div>
      </section>

      <section id="bang-gia" className="bb-section bb-anchor" aria-labelledby="pricing-title">
        <div className="bb-wrap">
          <div className="bb-section-heading"><p className="bb-eyebrow">Giá &amp; chính sách ưu đãi</p><h2 id="pricing-title">Chọn cách tham gia phù hợp</h2><p className="bb-editorial"><TalkshowCopy text={content.pricing.introduction} highlights={content.pricing.highlights.introduction} /></p></div>
          <div className="bb-pricing-grid">{content.pricing.options.map(plan => <article key={plan.id} className={`bb-price-card${plan.id === 'series' ? ' bb-price-series' : ''}`}>
            <h3>{plan.title}</h3>
            {plan.amount ? <p className="bb-price">
              <span className="bb-price-amounts">
                {plan.originalAmount && <span className="bb-price-previous"><del><span className="bb-sr-only">Giá gốc </span>{plan.originalAmount.toLocaleString('vi-VN')}</del><span className="bb-price-arrow" aria-hidden="true">→</span></span>}
                <strong>{plan.originalAmount && <span className="bb-sr-only">Giá combo </span>}{plan.amount.toLocaleString('vi-VN')}</strong>
              </span>
              <span className="bb-price-unit">VNĐ / {plan.unit}</span>
            </p> : <p className="bb-price bb-group-price"><strong>Ưu đãi theo nhóm</strong></p>}
            <p className="bb-editorial"><TalkshowCopy text={plan.description} highlights={plan.highlights.description} /></p>
            {plan.tiers && <dl className="bb-group-tiers">{plan.tiers.map(tier => <div key={tier.label}><dt>{tier.label}</dt><dd>Giảm {tier.discountPercent}%</dd></div>)}</dl>}
            <SectionLink className={`bb-button${plan.id !== 'series' ? ' bb-button-outline' : ''}`} section="dang-ky" onNavigate={go} onSelect={() => selectPlan(plan.id)}>{plan.id === 'group' ? 'Hỏi giá theo nhóm' : plan.id === 'series' ? 'Chọn combo buổi 2-3-4' : 'Chọn buổi lẻ'}</SectionLink>
          </article>)}</div>
          <p className="bb-pricing-note">Liên hệ Bê Brand để xác nhận quyền lợi của buổi đã diễn ra và các điều kiện ưu đãi theo nhóm.</p>
        </div>
      </section>

      <section id="cau-hoi" className="bb-section bb-faq-section bb-anchor" aria-labelledby="faq-title">
        <div className="bb-wrap bb-faq-layout">
          <div className="bb-section-heading"><p className="bb-eyebrow">Giải đáp cùng Bê</p><h2 id="faq-title">Câu hỏi thường gặp</h2></div>
          <div className="bb-faq-list">{content.faq.map(item => <details key={item.id} open><summary>{item.question}<ChevronDown size={20} aria-hidden="true" /></summary><p className="bb-editorial"><TalkshowCopy text={item.answer} highlights={item.highlights.answer} /></p></details>)}</div>
        </div>
      </section>

      <TalkshowRegistration selection={selection} onSelectionChange={setSelection} upcoming={upcoming} PaymentQr={PaymentQr} />
    </main>

    <footer id="ve-be-brand" className="bb-footer bb-anchor">
      <div className="bb-wrap bb-footer-inner">
        <SectionLink onNavigate={go} aria-label="Bê Brand Academy — về đầu trang"><img src="/logos/logo-light.svg" className="bb-logo" alt="Bê Brand" width="52" height="80" loading="lazy" /></SectionLink>
        <div><p className="bb-footer-name">Bê Brand Academy</p><p>Buzz and Enjoy Every Branding</p></div>
        <nav aria-label="Liên kết cuối trang"><SectionLink section="lo-trinh" onNavigate={go}>Lịch Talkshow</SectionLink><SectionLink section="cau-hoi" onNavigate={go}>Câu hỏi thường gặp</SectionLink><a href={FACEBOOK} target="_blank" rel="noopener noreferrer">Facebook Bê Brand</a></nav>
      </div>
    </footer>
  </div>;
}
