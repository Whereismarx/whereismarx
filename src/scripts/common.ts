/* Shared behaviour on every page: language, day/night, motion and meteors. */
import { initCamera } from './camera';
import { langOf, inLang, type Lang } from '../lib/lang';

export { inLang, type Lang };
export type Theme = 'day' | 'night';

export const root = document.documentElement;
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const store = (k: string, v?: string): string | null => {
  try {
    if (v === undefined) return sessionStorage.getItem(k);
    sessionStorage.setItem(k, v);
  } catch (e) {}
  return null;
};

export const PALETTE: Record<Theme, Record<string, string>> = {
  day: { s1: '#9da6ab', s2: '#9da6ab', r1: '#b4bec5', r2: '#9da6ab', r3: '#9aa6b8', r4: '#1d2634',under: '#6f7b92', ink: '#17212c', dim: '#47566a', paper: '#e9edee', panel: 'rgba(246,249,249,.60)', line: 'rgba(23,33,44,.16)', lampo: '0' },
  night: { s1: '#2b3a47', s2: '#2b3a47', r1: '#2b3a47', r2: '#2b3a47', r3: '#172a3f', r4: '#060c15',under: '#0e1927', ink: '#eef4f3', dim: '#a3b6c0', paper: '#0c1824', panel: 'rgba(9,18,29,.50)', line: 'rgba(238,244,243,.17)', lampo: '1' },
};

export const state = {
  lang: langOf(location.pathname), // the address decides
  theme: (store('wim-theme') as Theme) || 'night',
};

const mark = () => {
  document.querySelectorAll<HTMLElement>('[data-set-lang]').forEach((b) => b.classList.toggle('on', b.dataset.setLang === state.lang));
  document.querySelectorAll<HTMLElement>('[data-set-theme]').forEach((b) => b.classList.toggle('on', b.dataset.setTheme === state.theme));
  const still = root.classList.contains('still');
  document.querySelectorAll<HTMLElement>('[data-motion-en]').forEach((i) => (i.textContent = still ? 'off' : 'on'));
  document.querySelectorAll<HTMLElement>('[data-motion-zh]').forEach((i) => (i.textContent = still ? '关' : '开'));
};

/* links lead to pages in the language being read */
const localize = () =>
  document.querySelectorAll('a[href^="/"]:not([href^="//"])').forEach((a) => {
    const h = a.getAttribute('href')!;
    if (!/^\/(rss\.xml|images|keystatic)/.test(h)) a.setAttribute('href', inLang(h, state.lang));
  });

export function setLang(l: Lang) {
  if (l === state.lang) return;
  dispatchEvent(new CustomEvent('wim:beforelang', { detail: l }));
  state.lang = l;
  root.dataset.lang = l;
  root.lang = l === 'zh' ? 'zh-CN' : 'en';
  history.replaceState(history.state, '', inLang(location.pathname, l) + location.search + location.hash);
  localize();
  const t = l === 'zh' ? root.dataset.titleZh : root.dataset.titleEn;
  if (t) document.title = t;
  mark();
  dispatchEvent(new CustomEvent('wim:lang', { detail: l }));
}

/* What the browser fills in around the page: the strip behind the clock on phones, and what shows when the page is
   pulled past its end. Wall while wall is at the top of the screen, paper once the grass has come up.
   Older browsers read theme-color, iOS 26 the body's background colour (global.css, html.low). */
const HALL: Record<string, number> = { tall: 2170 / 2430, wide: 1010 / 1270 };
function tint() {
  const art = [...document.querySelectorAll<SVGSVGElement>('.scene svg.art')].find((a) => a.clientWidth || a.getBoundingClientRect().width);
  const r = art?.getBoundingClientRect();
  const past = !!r && r.top + r.height * HALL[art!.classList.contains('tall') ? 'tall' : 'wide'] < 0;
  const foot = scrollY > innerHeight / 2 && scrollY + innerHeight > document.documentElement.scrollHeight - 2;
  root.classList.toggle('low', past || foot);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', PALETTE[state.theme][past || foot ? 'paper' : 'r2']);
}

/* Travelling within a page. The browser's own smooth scrolling turns into a jump on computers whose system animations are
   off, and the site answers only to its own Motion switch, so the page is moved here. Longer ways take a little longer;
   the reader's wheel, finger or keys take over at once. */
let trip = 0;
const stop = () => { cancelAnimationFrame(trip); trip = 0; };
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((k) => addEventListener(k, stop, { passive: true }));
export function glide(to: () => number, done?: () => void) {
  stop();
  const go = (y: number) => scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  const goal = () => Math.max(0, Math.min(to(), document.documentElement.scrollHeight - innerHeight));
  const from = scrollY, way = Math.abs(goal() - from);
  if (root.classList.contains('still') || way < 2) { go(goal()); done?.(); return; }
  const ms = Math.min(1500, 420 + 9 * Math.sqrt(way));
  let t0 = 0;
  const step = (t: number) => {
    t0 ||= t;
    const p = Math.min(1, (t - t0) / ms), e = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
    go(from + (goal() - from) * e);
    if (p < 1) trip = requestAnimationFrame(step);
    else { trip = 0; done?.(); }
  };
  trip = requestAnimationFrame(step);
}

export function setTheme(t: Theme) {
  state.theme = t;
  store('wim-theme', t);
  root.dataset.theme = t;
  Object.entries(PALETTE[t]).forEach(([k, v]) => root.style.setProperty('--' + k, v));
  tint();
  mark();
  dispatchEvent(new CustomEvent('wim:theme', { detail: t }));
}

export const tx = (en: string, zh: string) => (state.lang === 'zh' ? zh : en);

let tt: number | undefined;
export function toast(m: string) {
  const t = $('toast');
  if (!t) return;
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(tt);
  tt = window.setTimeout(() => t.classList.remove('show'), 2400);
}

const SVGNS = 'http://www.w3.org/2000/svg';
const quiet = () => root.classList.contains('still') || document.hidden;

function sky(svg: SVGSVGElement) {
  const met = svg.querySelector('.meteors')!;
  const [mx, my, mw, mh] = svg.dataset.meteors!.split(',').map(Number); // the strip of open sky
  const off = () => quiet() || getComputedStyle(svg).display === 'none';
  const kind = svg.classList.contains('tall') ? 'tall' : 'wide';
  const meteor = () =>
    setTimeout(() => {
      if (state.theme === 'night' && !off()) {
        const x = mx + Math.random() * mw, y = my + Math.random() * mh, len = 150 + Math.random() * 100;
        const g = document.createElementNS(SVGNS, 'g');
        g.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + (108 + Math.random() * 12) + ')');
        const m = document.createElementNS(SVGNS, 'rect');
        m.setAttribute('width', String(len));
        m.setAttribute('height', kind === 'tall' ? '2.4' : '1.5');
        m.setAttribute('fill', 'url(#mtg-' + kind + ')');
        m.setAttribute('class', 'met');
        g.appendChild(m);
        met.appendChild(g);
        setTimeout(() => g.remove(), 900);
      }
      meteor();
    }, 7000 + Math.random() * 14000);
  meteor();
}

export function initCommon() {
  initCamera();
  document.querySelectorAll<HTMLElement>('[data-set-lang]').forEach((b) => (b.onclick = () => setLang(b.dataset.setLang as Lang)));
  document.querySelectorAll<HTMLElement>('[data-set-theme]').forEach((b) => (b.onclick = () => setTheme(b.dataset.setTheme as Theme)));
  document.querySelectorAll<HTMLElement>('[data-motion]').forEach(
    (b) =>
      (b.onclick = () => {
        const v = !root.classList.contains('still');
        root.classList.toggle('still', v);
        store('wim-motion', v ? 'off' : 'on');
        mark();
      })
  );
  root.dataset.lang = state.lang;
  localize();
  mark();
  document.querySelectorAll<SVGSVGElement>('.scene svg.art').forEach(sky);
  addEventListener('scroll', tint, { passive: true });
  addEventListener('resize', tint);
  addEventListener('pageshow', tint);
  tint();
}
