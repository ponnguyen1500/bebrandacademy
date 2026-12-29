import test from 'node:test';
import assert from 'node:assert/strict';
import { sectionHref, resolveTalkshowLocation } from '../src/talkshowRouting.js';

const canonical = '/#/talkshow';
const pagePaths = [
  '/', '/about', '/academy', '/academy/course', '/mentors', '/mentors/profile',
  '/showcase', '/showcase/project', '/events', '/talkshow/02', '/journal',
  '/journal/article', '/community', '/contact', '/thanks', '/policies', '/talkshow',
];
const aliases = [
  'top', 'main', 'about', 'speakers', 'talkshow', 'journey', 'register', 'why', 'faq',
  '/talkshow/chuoi-5-buoi', '/khoa-hoc', '/ve-be-brand', '/su-kien', '/kien-thuc',
  '/cong-dong', '/lien-he', '/cam-on', '/chinh-sach', '/register/options',
  '/register/form', '/register/confirmation',
];
const sections = [
  'tong-quan', 'doi-tuong', 'lo-trinh', 'sap-dien-ra', 'da-dien-ra',
  'quyen-loi', 'bang-gia', 've-be-brand', 'cau-hoi', 'dang-ky',
];

test('a bare website load opens Talkshow and the canonical route stays stable', () => {
  assert.deepEqual(resolveTalkshowLocation(), {
    url: canonical, section: 'tong-quan', redirected: true,
  });
  assert.deepEqual(resolveTalkshowLocation({ pathname: '/', hash: '#/talkshow' }), {
    url: canonical, section: 'tong-quan', redirected: false,
  });
});

test('every former page hash is gated, including hash queries from old CTAs', () => {
  for (const path of pagePaths) {
    const result = resolveTalkshowLocation({
      pathname: '/', hash: `#${path}?topic=course&session=03&plan=group`,
    });
    assert.equal(result.section, path === '/talkshow/02' ? 'da-dien-ra' : 'tong-quan', path);
    assert.equal(result.url, `/${sectionHref(result.section)}`, path);
    assert.ok(!/[?&](topic|session|plan)=/.test(result.url), path);
  }
});

test('all former direct paths enter the one public page with campaign attribution intact', () => {
  for (const path of [...pagePaths, '/PREVIEW-WITHOUT-NPM.html', '/PREVIEW-SCREENSHOT.jpg']) {
    const result = resolveTalkshowLocation({ pathname: path, search: '?utm_source=facebook&utm_campaign=Talkshow%205&x=1&x=2' });
    assert.ok(result.url.startsWith('/?utm_source=facebook&utm_campaign=Talkshow%205&x=1&x=2#/talkshow'), path);
    assert.equal(result.section, path === '/talkshow/02' ? 'da-dien-ra' : 'tong-quan', path);
    assert.equal(result.redirected, true, path);
  }
});

test('all historical hash aliases resolve to the Talkshow overview', () => {
  for (const path of aliases) {
    const result = resolveTalkshowLocation({ hash: `#${path}` });
    assert.equal(result.url, canonical, path);
    assert.equal(result.section, 'tong-quan', path);
  }
});

test('old session detail URLs land on the matching past or upcoming section', () => {
  for (const number of ['01', '02', '03', '04', '05']) {
    const section = ['01', '02', '03'].includes(number) ? 'da-dien-ra' : 'sap-dien-ra';
    for (const location of [
      { hash: `#/talkshow/${number}?topic=talkshow&plan=single` },
      { pathname: `/talkshow/${number}` },
      { pathname: `/talkshow/${number}/` },
    ]) {
      const result = resolveTalkshowLocation(location);
      assert.equal(result.section, section);
      assert.equal(result.url, `/${sectionHref(section)}`);
    }
  }
});

test('every supported section round-trips and top has one canonical spelling', () => {
  for (const section of sections) {
    const result = resolveTalkshowLocation({ pathname: '/', hash: sectionHref(section) });
    assert.equal(result.section, section);
    assert.equal(result.url, `/${sectionHref(section)}`);
    assert.equal(result.redirected, false);
  }
  assert.equal(resolveTalkshowLocation({ hash: '#/talkshow?section=tong-quan' }).url, canonical);
});

test('valid section links discard stale or unknown hash parameters', () => {
  const result = resolveTalkshowLocation({
    pathname: '/', search: '?utm_source=email&utm_content=a+b',
    hash: '#/talkshow?topic=talkshow&section=bang-gia&session=04&plan=series&next=https%3A%2F%2Fexample.com',
  });
  assert.deepEqual(result, {
    url: '/?utm_source=email&utm_content=a+b#/talkshow?section=bang-gia',
    section: 'bang-gia', redirected: true,
  });
});

test('unknown/malformed sections and archived paths cannot select another public page', () => {
  for (const hash of [
    '#/talkshow?section=about', '#/talkshow?section=', '#/talkshow?section=%ZZ',
    '#/talkshow?section=%2F%2Fexample.com', '#/talkshow?section=%3Cscript%3E',
    '#/about?section=bang-gia', '#/talkshow/06', '#/unknown', '#%E0%A4%A',
  ]) assert.equal(resolveTalkshowLocation({ hash }).url, canonical, hash);
  assert.equal(sectionHref('about'), '#/talkshow');
  assert.equal(sectionHref(undefined), '#/talkshow');
});

test('the destination is always same-origin even for hostile location-like strings', () => {
  for (const pathname of ['//example.com', 'https://example.com', '/%2Fexample.com']) {
    const result = resolveTalkshowLocation({ pathname, search: '?next=https://example.com/#escape', hash: '#//example.com' });
    assert.ok(result.url.startsWith('/?'));
    assert.ok(!result.url.startsWith('//'));
    assert.equal(result.url, '/?next=https://example.com/%23escape#/talkshow');
  }
});

test('canonical section hashes take precedence over an old pathname and the resolver is pure', () => {
  const location = Object.freeze({ pathname: '/talkshow/01', search: '?utm_source=test', hash: '#/talkshow?section=dang-ky' });
  const result = resolveTalkshowLocation(location);
  assert.deepEqual(result, {
    url: '/?utm_source=test#/talkshow?section=dang-ky', section: 'dang-ky', redirected: true,
  });
  assert.deepEqual(resolveTalkshowLocation(location), result);
});
