const TALKSHOW_HASH = '#/talkshow';
const TOP_SECTION = 'tong-quan';
const SECTIONS = new Set([
  TOP_SECTION,
  'doi-tuong',
  'lo-trinh',
  'sap-dien-ra',
  'da-dien-ra',
  'quyen-loi',
  'bang-gia',
  've-be-brand',
  'cau-hoi',
  'dang-ky',
]);

/** Return a local anchor for a public Talkshow section. */
export function sectionHref(id) {
  return SECTIONS.has(id) && id !== TOP_SECTION
    ? `${TALKSHOW_HASH}?section=${id}`
    : TALKSHOW_HASH;
}

function normalizePath(value) {
  let path = typeof value === 'string' ? value : '';
  try {
    path = decodeURIComponent(path);
  } catch {
    return '';
  }
  return `/${path.replace(/^\/+|\/+$/g, '')}`;
}

function preservedSearch(value) {
  if (typeof value !== 'string' || !value || value === '?') return '';
  const query = value.startsWith('?') ? value.slice(1) : value;
  // Keep campaign values, duplicate parameters and their original encoding.
  // A literal fragment/control character cannot escape into the route.
  return `?${query.replace(/[#\r\n\t]/g, character => encodeURIComponent(character))}`;
}

/**
 * Resolve every public location to the single Talkshow page.
 * The outer search (for example UTM attribution) is preserved. Hash queries
 * accept only an allowlisted section; legacy topic/session/plan are discarded.
 * Return values are independent of window/history so this can be tested in Node.
 */
export function resolveTalkshowLocation({ pathname = '/', search = '', hash = '' } = {}) {
  const fragment = typeof hash === 'string' ? hash.replace(/^#/, '') : '';
  const queryAt = fragment.indexOf('?');
  const hashPath = queryAt === -1 ? fragment : fragment.slice(0, queryAt);
  const hashQuery = queryAt === -1 ? '' : fragment.slice(queryAt + 1);
  const path = normalizePath(hashPath || pathname);
  let section = TOP_SECTION;

  if (path === '/talkshow') {
    const candidate = new URLSearchParams(hashQuery).get('section');
    if (SECTIONS.has(candidate)) section = candidate;
  } else {
    const event = path.match(/^\/talkshow\/0?([1-5])$/);
    if (event) section = ['1', '2', '3'].includes(event[1]) ? 'da-dien-ra' : 'sap-dien-ra';
  }

  const url = `/${preservedSearch(search)}${sectionHref(section)}`;
  const current = `${pathname || '/'}${search || ''}${hash || ''}`;
  return { url, section, redirected: current !== url };
}
