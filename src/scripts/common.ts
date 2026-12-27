/* Shared behaviour on every page: language, day/night, motion, meteors and birds. */
import { initCamera } from './camera';

export type Lang = 'en' | 'zh';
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
  day: { s1: '#dce1e2', s2: '#dce1e2', r1: '#b4bec5', r2: '#dce1e2', r3: '#9aa6b8', r4: '#1d2634',under: '#6f7b92', ink: '#17212c', dim: '#47566a', paper: '#e9edee', panel: 'rgba(236,240,240,.93)', line: 'rgba(23,33,44,.16)', lampo: '0' },
  night: { s1: '#2b4558', s2: '#2b4558', r1: '#2b4558', r2: '#2b4558', r3: '#172a3f', r4: '#060c15',under: '#0e1927', ink: '#eef4f3', dim: '#a3b6c0', paper: '#0c1824', panel: 'rgba(9,18,29,.80)', line: 'rgba(238,244,243,.17)', lampo: '1' },
};

export const state = {
  lang: (store('wim-lang') as Lang) || 'en',
  theme: (store('wim-theme') as Theme) || 'night',
};

const mark = () => {
  document.querySelectorAll<HTMLElement>('[data-set-lang]').forEach((b) => b.classList.toggle('on', b.dataset.setLang === state.lang));
  document.querySelectorAll<HTMLElement>('[data-set-theme]').forEach((b) => b.classList.toggle('on', b.dataset.setTheme === state.theme));
  const still = root.classList.contains('still');
  document.querySelectorAll<HTMLElement>('[data-motion-en]').forEach((i) => (i.textContent = still ? 'off' : 'on'));
  document.querySelectorAll<HTMLElement>('[data-motion-zh]').forEach((i) => (i.textContent = still ? '关' : '开'));
};

export function setLang(l: Lang) {
  if (l === state.lang) return;
  dispatchEvent(new CustomEvent('wim:beforelang', { detail: l }));
  state.lang = l;
  store('wim-lang', l);
  root.dataset.lang = l;
  const t = l === 'zh' ? root.dataset.titleZh : root.dataset.titleEn;
  if (t) document.title = t;
  mark();
  dispatchEvent(new CustomEvent('wim:lang', { detail: l }));
}

export function setTheme(t: Theme) {
  state.theme = t;
  store('wim-theme', t);
  root.dataset.theme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', PALETTE[t].s1);
  Object.entries(PALETTE[t]).forEach(([k, v]) => root.style.setProperty('--' + k, v));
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
  const brd = svg.querySelector('.birds')!;
  const [bx, by, bw, bh] = svg.dataset.birds!.split(',').map(Number); // where flocks rise from
  const [mx, my, mw, mh] = svg.dataset.meteors!.split(',').map(Number); // the strip of open sky
  const off = () => quiet() || getComputedStyle(svg).display === 'none';
  const kind = svg.classList.contains('tall') ? 'tall' : 'wide';
  const meteor = () =>
    setTimeout(() => {
      if (state.theme === 'night' && !off()) {
        const x = mx + Math.random() * mw, y = my + Math.random() * mh, len = 150 + Math.random() * 100;
        const g = document.createElementNS(SVGNS, 'g');
        g.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(155)');
        const m = document.createElementNS(SVGNS, 'rect');
        m.setAttribute('width', String(len));
        m.setAttribute('height', '1.3');
        m.setAttribute('fill', 'url(#mtg-' + kind + ')');
        m.setAttribute('class', 'met');
        g.appendChild(m);
        met.appendChild(g);
        setTimeout(() => g.remove(), 900);
      }
      meteor();
    }, 7000 + Math.random() * 14000);
  let first = true;
  const birds = () =>
    setTimeout(
      () => {
        if (state.theme === 'day' && !off()) {
          const n = 2 + Math.floor(Math.random() * 4), x0 = bx + Math.random() * bw, y0 = by + Math.random() * bh, fx = 140 + Math.random() * 180, fy = -(240 + Math.random() * 120);
          for (let k = 0; k < n; k++) {
            const o = document.createElementNS(SVGNS, 'g');
            o.setAttribute('transform', 'translate(' + (x0 + k * 9 + Math.random() * 10) + ' ' + (y0 + Math.random() * 12) + ') scale(.62)');
            const f = document.createElementNS(SVGNS, 'g');
            f.setAttribute('class', 'fly');
            f.style.setProperty('--fx', fx + Math.random() * 60 + 'px');
            f.style.setProperty('--fy', fy + Math.random() * 50 + 'px');
            f.style.animationDelay = k * 0.18 + Math.random() * 0.2 + 's';
            const w = document.createElementNS(SVGNS, 'path');
            w.setAttribute('d', 'M-5 0Q-2.5-2.6 0 0Q2.5-2.6 5 0');
            w.setAttribute('fill', 'none');
            w.setAttribute('stroke', 'var(--r4)');
            w.setAttribute('stroke-width', '1.1');
            w.setAttribute('class', 'wing');
            w.style.animationDelay = -Math.random() * 0.3 + 's';
            f.appendChild(w);
            o.appendChild(f);
            brd.appendChild(o);
            setTimeout(() => o.remove(), 8000);
          }
        }
        birds();
      },
      first ? ((first = false), 3500 + Math.random() * 3000) : 14000 + Math.random() * 18000
    );
  meteor();
  birds();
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
  mark();
  document.querySelectorAll<SVGSVGElement>('.scene svg.art').forEach(sky);
  // what shows beyond the page's end when it is pulled: wall above the top, paper below the foot
  const low = () => root.classList.toggle('low', scrollY > innerHeight / 2);
  addEventListener('scroll', low, { passive: true });
  low();
}
