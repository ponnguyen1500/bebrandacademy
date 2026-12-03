import { useCallback, useEffect, useState } from 'react';
import TalkshowPage from './TalkshowPage.jsx';
import { resolveTalkshowLocation, sectionHref } from './talkshowRouting.js';

function scrollToSection(section, instant = false) {
  const target = document.getElementById(section);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target?.scrollIntoView({ behavior: instant || reducedMotion ? 'instant' : 'smooth', block: 'start' });
}

export default function App() {
  const [section, setSection] = useState('tong-quan');

  useEffect(() => {
    let frame;
    const sync = (instant = false) => {
      const resolved = resolveTalkshowLocation(window.location);
      if (resolved.redirected) window.history.replaceState(null, '', resolved.url);
      setSection(resolved.section);
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => scrollToSection(resolved.section, instant));
    };
    const onHistory = () => sync();
    sync(true);
    window.addEventListener('hashchange', onHistory);
    window.addEventListener('popstate', onHistory);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', onHistory);
      window.removeEventListener('popstate', onHistory);
    };
  }, []);

  const navigate = useCallback((nextSection) => {
    const resolved = resolveTalkshowLocation({ pathname: '/', search: window.location.search, hash: sectionHref(nextSection) });
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== resolved.url) {
      window.history.pushState(null, '', resolved.url);
    }
    setSection(resolved.section);
    window.requestAnimationFrame(() => scrollToSection(resolved.section));
  }, []);

  return <TalkshowPage activeSection={section} onNavigate={navigate} />;
}
