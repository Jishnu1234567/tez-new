import { useEffect, useLayoutEffect, useState } from 'react';

// Helpers that keep the first render identical on the server (prerender) and in the
// browser, then adapt to the device once the page is running.

/* useLayoutEffect in the browser, useEffect during the build-time render (no warning). */
export const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/* False on the first render, then the live result of the media query. */
export function useMediaQuery(query) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/* True once the component is running in the browser. */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/* True a moment after the window "load" event, once the first paint is done.
   Heavy, non-critical downloads (hero videos) wait for this so they never compete
   with the fonts, poster and script the first paint needs. */
export function useAfterLoad(delay = 900) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let timer;
    const go = () => { timer = setTimeout(() => setReady(true), delay); };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
    return () => { clearTimeout(timer); window.removeEventListener('load', go); };
  }, [delay]);
  return ready;
}

/* Picks the phone or desktop video only after the page has loaded (the poster shows
   until then), so phones never start the large file and the video never delays LCP. */
export function useVideoSrc(desktop, mobile, query = '(max-width: 900px)') {
  const ready = useAfterLoad();
  const small = useMediaQuery(query);
  if (!ready) return undefined;
  return small && mobile ? mobile : desktop;
}
