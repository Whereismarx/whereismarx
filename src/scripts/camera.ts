/* Going from one page to another, the camera moves: every page looks at the same building, only from another framing.
   The move is played on the page being left; the next page then opens on exactly the framing where it ended. */
import { root, store } from './common';

type Kind = 'home' | 'hero';
type View = { s: number; x: number; y: number; w: number; top: number }; // screen = drawing * s + (x, y)
const T = 1150, EASE = 'cubic-bezier(.62,0,.18,1)';
const kindOf = (path: string): Kind | null => (path === '/' ? 'home' : /^\/(about|essays\/[^/]+)\/?$/.test(path) ? 'hero' : null);
let played: Animation[] = [], busy = false;

/* sizes the next page will have, read from the shared style sheet */
function measure(width: number) {
  const p = document.createElement('div');
  p.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${width}px`;
  p.innerHTML = '<i style="display:block;height:var(--hh);padding-left:var(--edge)"></i><i style="display:block;width:100px;height:100px;overflow:scroll"></i>';
  document.body.append(p);
  const [a, b] = p.children as unknown as HTMLElement[], cs = getComputedStyle(a);
  const out = { hh: parseFloat(cs.height), edge: parseFloat(cs.paddingLeft), bar: b.offsetWidth - b.clientWidth };
  p.remove();
  return out;
}
/* the wide home page moves its picture to the left when the archive would cover the canyon (index.astro) */
const shift = (W: number, H: number) => (W > 900 ? Math.max(0, Math.max(W / 1550, H / 900) * 855 - (W - Math.min(540, Math.max(380, W * 0.38)))) : 0);

function framing(svg: SVGSVGElement, to: Kind, W: number, H: number): View {
  const [x, , w, h, al] = svg.dataset[to]!.split(' '), vx = +x, vw = +w, sh = to === 'home' && svg.classList.contains('wide') ? shift(W, H) : 0;
  const s = Math.max((W + sh) / vw, H / +h), ox = al === 'xMid' ? (W - vw * s) / 2 - vx * s : -vx * s - sh;
  return { s, x: ox, y: H - 900 * s, w: vw, top: 900 - H / s };
}

function play(url: string, to: Kind): boolean {
  const scene = document.getElementById('scene'), svg = [...document.querySelectorAll<SVGSVGElement>('#scene svg.art')].find((s) => getComputedStyle(s).display !== 'none');
  if (!scene || !svg || !svg.animate) return false;
  const from: Kind = scene.classList.contains('in-home') ? 'home' : 'hero';
  const box = scene.getBoundingClientRect();
  if (from === to || box.bottom < innerHeight * 0.45) return false; // same framing, or scrolled away from it
  // the next page may show the other drawing
  const tall = svg.classList.contains('tall');
  if (tall !== (to === 'home' ? innerWidth <= innerHeight : innerWidth <= 760)) return false;
  const m0 = measure(innerWidth), W = to === 'hero' ? innerWidth - m0.bar : innerWidth, m = measure(W);
  const H = to === 'hero' ? m.hh : innerWidth > 900 ? innerHeight : Math.max(innerHeight, innerWidth > innerHeight ? 560 : 520);
  const b = framing(svg, to, W, H), ctm = svg.getScreenCTM()!, r = svg.getBoundingClientRect();
  const k = b.s / ctm.a, tx = b.x - r.left - k * (ctm.e - r.left), ty = b.y - r.top - k * (ctm.f - r.top);
  const opt = { duration: T, easing: EASE, fill: 'forwards' as const };
  const run = (el: Element, frames: Keyframe[], o = {}) => played.push(el.animate(frames, { ...opt, ...o }));
  played = [];
  root.classList.add('move');
  run(svg, [{ transform: 'none' }, { transform: `translate(${tx}px,${ty}px) scale(${k})` }]);
  // the drawing ends where the frame ends, so the full window closes to a band across the top by itself

  // the slab that carries the navigation slides in from above, or out
  const here = svg.querySelector('.cornice')!, head = document.querySelector<HTMLElement>('.site-head')!, top0 = -ctm.f / ctm.d, front = (window as any).wimFront(svg, head.offsetHeight), away = Math.min(0, Math.min(top0, b.top) - (to === 'hero' ? b.top : top0)) - 420;
  if (to === 'hero') {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'cornice next');
    here.after(g);
    (window as any).wimSlab(g, { x: -b.x / b.s, w: W / b.s, top: b.top }, front / b.s, tall ? 6 : 3.4);
    run(g, [{ transform: `translateY(${away}px)` }, { transform: 'none' }], { easing: 'cubic-bezier(.5,0,.15,1)' });
  } else {
    if (tall) {
      const g = here.cloneNode() as SVGGElement;
      here.before(g);
      (window as any).wimSlab(g, { x: -b.x / b.s, w: W / b.s, top: b.top }, front / b.s, tall ? 6 : 3.4);
    }
    run(here, [{ transform: 'none' }, { transform: `translateY(${away}px)` }]);
  }
  // the walker walks to where the next page has him
  const wk = svg.querySelector<SVGGElement>('.walker')!, at = (v: Kind) => { const [x, y, z] = wk.dataset[v]!.split(' '); return `translate(${x}px,${y}px) scale(${z})`; };
  if (wk.dataset.home !== wk.dataset.hero) run(wk, [{ transform: at(from) }, { transform: at(to) }]);
  // the header keeps to the grid of the page being entered
  const side = to === 'hero' ? m.edge : parseFloat(getComputedStyle(root).getPropertyValue('--m')), cs = getComputedStyle(head);
  run(head, [
    { paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, transform: 'none' },
    { paddingLeft: side + 'px', paddingRight: side + (to === 'hero' ? m0.bar : -Math.min(m0.bar, innerWidth - root.clientWidth)) + 'px', transform: `translateY(${-head.getBoundingClientRect().top}px)` },
  ]);
  // the window of the essay being opened is the one that burns brightest
  const slug = url.match(/\/essays\/([^/?#]+)/)?.[1];
  if (slug) svg.querySelectorAll<SVGGElement>('.lp').forEach((l) => l.classList.toggle('on', l.dataset.slug === slug));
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
    location.href = url;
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
  if (!all.length) return;
  root.classList.remove('move');
  const svg = all[0].effect && ((all[0].effect as KeyframeEffect).target as SVGSVGElement);
  if (svg) svg.style.overflow = 'visible';
  if (svg) svg.style.transformOrigin = '0 0';
  all.forEach((a) => a.reverse());
  Promise.all(all.map((a) => a.finished)).catch(() => {}).then(() => {
    all.forEach((a) => a.cancel());
    document.querySelectorAll('#scene .cornice.next').forEach((g) => g.remove());
    if (svg) { svg.style.overflow = ''; svg.style.transformOrigin = ''; }
  });
});

export function initCamera() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
    if (!a || a.target || a.origin !== location.origin || a.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '') || !kindOf(a.pathname) || a.hash) return;
    e.preventDefault();
    go(a.href);
  });
}
