/* Going from one page to another, the camera moves: every page looks at the same building, only from another framing.
   The move is played on the page being left; the next page then opens on exactly the framing where it ended. */
import { root, store } from './common';
import { bare } from '../lib/lang';

type Kind = 'home' | 'hero';
type View = { s: number; x: number; y: number }; // screen = drawing * s + (x, y)
const T = 1150, EASE = 'cubic-bezier(.62,0,.18,1)';
const kindOf = (path: string): Kind | null => (bare(path) === '/' ? 'home' : /^\/(about|(\d{4}|undated)\/[^/]+)\/?$/.test(bare(path)) ? 'hero' : null);
let played: Animation[] = [], busy = false;

/* sizes the next page will have, read from the shared style sheet */
function measure(width: number) {
  const p = document.createElement('div');
  p.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${width}px`;
  p.innerHTML = '<i style="display:block;height:var(--hh);padding-left:var(--edge);"></i><i style="display:block;width:100px;height:100px;overflow:scroll"></i><i style="display:block;height:var(--fh)"></i>';
  document.body.append(p);
  const [a, b, c] = p.children as unknown as HTMLElement[], cs = getComputedStyle(a);
  const out = { hh: parseFloat(cs.height), edge: parseFloat(cs.paddingLeft), bar: b.offsetWidth - b.clientWidth, fh: c.offsetHeight };
  p.remove();
  return out;
}
function framing(tall: boolean, to: Kind, W: number, H: number, edge: number): View {
  const tl = Math.min(0, innerWidth - 99 - (innerWidth / 928) * 740) - 60 * (innerWidth / 928); // --tl in global.css
  if (to === 'home') {
    // as in index.astro: --hs and the place of the drawing
    const pw = Math.min(540, Math.max(380, W * 0.38));
    const side = W > 900, foot = tall ? 1010 : side ? 1020 : 900; // what the bottom of the first screen falls on
    const s = tall ? (side ? W - pw : W) / 928 : side ? Math.max(H / 1200, (W - pw) / 1840) : Math.max(W / 1550, H / 900);
    return { s, x: tall ? (side ? -116 * s : tl) : side ? W - pw - 1080 * s : -50 * s, y: H - foot * s };
  }
  // as in global.css: --u and the place of the drawing on inner pages
  const V = innerWidth, s = tall ? V / 928 : Math.max(0.6, V / 2360, Math.min(V / 2000, 0.95));
  const left = Math.min(0, V > 860 ? Math.max(W - 2360 * s, W / 2 - 1000 * s) : 0, V > 860 ? W - edge - 368 - 1517 * s : W - edge - 79 - 1502 * s);
  return { s, x: tall ? tl : left + 760 * s, y: H - 900 * s };
}

function play(url: string, to: Kind): boolean {
  const scene = document.getElementById('scene'), svg = [...document.querySelectorAll<SVGSVGElement>('#scene svg.art')].find((s) => getComputedStyle(s).display !== 'none');
  if (!scene || !svg || !svg.animate) return false;
  const from: Kind = scene.classList.contains('in-home') ? 'home' : 'hero';
  const box = scene.getBoundingClientRect();
  if (from === to || box.bottom < innerHeight * 0.3) return false; // same framing, or scrolled away from it
  // the next page may show the other drawing
  const tall = svg.classList.contains('tall');
  if (tall !== (to === 'home' ? innerWidth <= innerHeight : innerWidth <= 500)) return false;
  const m0 = measure(innerWidth), W = to === 'hero' ? innerWidth - m0.bar : innerWidth, m = measure(W);
  const H = to === 'hero' ? m.hh : innerWidth > 900 ? innerHeight : m.fh;
  const b = framing(tall, to, W, H, m.edge), ctm = svg.getScreenCTM()!, r = svg.getBoundingClientRect();
  const k = b.s / ctm.a, tx = b.x - r.left - k * (ctm.e - r.left), ty = b.y - r.top - k * (ctm.f - r.top);
  const opt = { duration: T, easing: EASE, fill: 'forwards' as const };
  const run = (el: Element, frames: Keyframe[], o = {}) => played.push(el.animate(frames, { ...opt, ...o }));
  played = [];
  root.classList.add('move');
  run(svg, [{ transform: 'none' }, { transform: `translate(${tx}px,${ty}px) scale(${k})` }]);
  // the drawing ends where the frame ends, so the full window closes to a band across the top by itself

  const head = document.querySelector<HTMLElement>('.site-head')!;
  // the header keeps to the grid of the page being entered
  const side = to === 'hero' ? m.edge : parseFloat(getComputedStyle(root).getPropertyValue('--m')), cs = getComputedStyle(head);
  run(head, [
    { paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, transform: 'none' },
    { paddingLeft: side + 'px', paddingRight: side + (to === 'hero' ? m0.bar : -Math.min(m0.bar, innerWidth - root.clientWidth)) + 'px', transform: `translateY(${-head.getBoundingClientRect().top}px)` },
  ]);
  // the window of the essay being opened is the one that burns brightest
  const path = bare(url).replace(/\/$/, '');
  if (svg.querySelector(`.lp[data-path="${CSS.escape(path)}"]`)) svg.querySelectorAll<SVGGElement>('.lp').forEach((l) => l.classList.toggle('on', l.dataset.path === path));
  return true;
}

export function go(url: string) {
  if (busy) return;
  const to = new URL(url, location.href), kind = to.origin === location.origin ? kindOf(to.pathname) : null;
  if (!kind || root.classList.contains('still')) { location.href = url; return; }
  const moved = play(to.pathname, kind);
  if (!moved) {
    // between two inner pages the framing is the same, so only the text changes
    store('wim-cam', kindOf(location.pathname) === kind && scrollY < 40 ? 'fade' : 'settle');
    root.classList.add('move'); // the old text goes first
    busy = true;
    setTimeout(() => { location.href = url; }, 280);
    return;
  }
  busy = true;
  store('wim-cam', 'fade');
  setTimeout(() => { location.href = url; }, T - 90); // the move is all but over; this page stays up until the next one is ready
}

/* the Back button brings this page back as it was left: play the move in reverse */
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  store('wim-cam', '');
  busy = false;
  const all = played;
  played = [];
  root.classList.remove('move');
  if (!all.length) return;
  const svg = all[0].effect && ((all[0].effect as KeyframeEffect).target as SVGSVGElement);
  if (svg) svg.style.overflow = 'visible';
  if (svg) svg.style.transformOrigin = '0 0';
  all.forEach((a) => a.reverse());
  Promise.all(all.map((a) => a.finished)).catch(() => {}).then(() => {
    all.forEach((a) => a.cancel());
    if (svg) { svg.style.overflow = ''; svg.style.transformOrigin = ''; }
  });
});

export function initCamera() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a[href]');
    if (!a || a.getAttribute('target')) return;
    const u = new URL(a.getAttribute('href')!, location.href); // also for links inside the drawing
    if (u.origin !== location.origin || u.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '') || !kindOf(u.pathname) || u.hash) return;
    e.preventDefault();
    go(u.href);
  });
}
