/* A picture of the essay to post elsewhere: its opening sentence, or a passage the reader has selected, on the wall of
   the same building, with the title, the address and a QR code on the paper below. Everything in the scene is taken from
   the drawing already on the page (src/components/Scene.astro), so the card changes when the site does. */
import qrcode from 'qrcode-generator';
import { pieces } from '../lib/zh';
import { PALETTE, state, store, toast, tx, type Theme } from './common';

type Essay = { slug: string; no: string; url: string; title: string; line: string; lens: string; zh: boolean };
type Shape = 'tall' | 'square' | 'story' | 'wide';
/* w, h: size. band: height of the paper at the foot, whose upper edge stands at 930 in the drawing. art, k, x0: which
   drawing, its scale, and where its left edge is cut. text: width of the sentence, always short of the wall's lit edge.
   top: how high the sentence may reach. size: its largest type, English and Chinese. */
const SHAPES: Record<Shape, { w: number; h: number; band: number; art: 'tall' | 'wide'; k: number; x0: number; m: number; text: number; top: number; size: [number, number]; foot: number; name: [string, string]; use: [string, string] }> = {
  tall: { w: 1080, h: 1440, band: 244, art: 'tall', k: 1.03, x0: 72, m: 76, text: 650, top: 200, size: [96, 80], foot: 60, name: ['Portrait', '竖图'], use: ['3:4, for Instagram and Xiaohongshu', '3:4，适合小红书、朋友圈'] },
  square: { w: 1080, h: 1080, band: 226, art: 'tall', k: 1.03, x0: 72, m: 76, text: 650, top: 170, size: [84, 70], foot: 52, name: ['Square', '方图'], use: ['1:1, for feeds and group chats', '1:1，适合朋友圈、群聊'] },
  story: { w: 1080, h: 1920, band: 424, art: 'tall', k: 1.03, x0: 72, m: 76, text: 650, top: 300, size: [96, 84], foot: 236, name: ['Story', '满屏'], use: ['9:16, for stories and phone screens', '9:16，适合视频号、快拍等满屏位置'] },
  wide: { w: 1600, h: 900, band: 182, art: 'wide', k: 0.93, x0: -540, m: 84, text: 960, top: 150, size: [88, 74], foot: 44, name: ['Landscape', '横图'], use: ['16:9, for X and LinkedIn', '16:9，适合 X、LinkedIn、微博'] },
};
const FONT = '"Cormorant Garamond Variable","Noto Serif SC Variable",serif', OUT = 4 / 3;
const cjk = (t: string) => /[\u3400-\u9fff]/.test(t);

const pics = new Map<string, Promise<HTMLImageElement | null>>();
const pic = (src: string) => {
  if (!pics.has(src)) pics.set(src, (async () => {
    const i = new Image(); i.src = src;
    try { await i.decode(); return i; } catch (e) { pics.delete(src); return null; }
  })());
  return pics.get(src)!;
};

/* a passage in Chinese runs to the end of each line, as in the text; only the marks keep to their words */
const signs = (t: string) => t.match(/[“‘《（「『]*(?:[A-Za-z0-9’'.%-]+|[^])[，。、；：！？”’》）」』…—]*/g) || [t];
function lines(x: CanvasRenderingContext2D, t: string, max: number, run = false): string[] {
  const out: string[] = [], wide = (s: string) => x.measureText(s.trimEnd()).width > max;
  let cur = '';
  const parts = (cjk(t) ? (run ? signs(t) : pieces(t)) : t.split(/(?<=\s)/)).flatMap((p) => (wide(p) ? [...p] : [p]));
  for (const p of parts) if (cur && wide(cur + p)) { out.push(cur.trimEnd()); cur = p; } else cur += p;
  if (cur) out.push(cur.trimEnd());
  return out;
}
/* as many lines as needed, then as even as they will go */
function even(x: CanvasRenderingContext2D, t: string, max: number): string[] {
  const best = lines(x, t, max);
  if (best.length < 2 || best.length > 6) return best;
  let lo = max / 2, hi = max;
  while (hi - lo > 4) { const mid = (lo + hi) / 2; if (lines(x, t, mid).length > best.length) lo = mid; else hi = mid; }
  return lines(x, t, hi);
}

export async function draw(e: Essay, shape: Shape, theme: Theme, code: boolean, quote: string): Promise<HTMLCanvasElement> {
  const S = SHAPES[shape], p = PALETTE[theme], night = theme === 'night';
  const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;left:-9999px;top:0;font-variant-numeric:lining-nums;font-feature-settings:"lnum"'; document.body.append(c); c.width = S.w * OUT; c.height = S.h * OUT;
  const x = c.getContext('2d')!;
  const font = (w: number, s: number, spacing = 0) => { x.font = `${w} ${s}px ${FONT}`; if ('letterSpacing' in x) (x as any).letterSpacing = spacing * s + 'px'; };
  const inner = quote.replace(/“/g, '‘').replace(/”/g, '’');
  const say = quote ? '“' + inner + '”' : e.line || e.title, zh = cjk(say);
  // the letters come in parts; ask for the ones this card needs
  await Promise.all([[zh ? 300 : 400, say], [500, e.title + e.lens + 'No.Whereismarx·0123456789/']].map(([w, t]) => document.fonts.load(`${w} 40px ${FONT}`, String(t)).catch(() => {})));
  const svg = document.querySelector<SVGSVGElement>('#scene .' + S.art)!;
  const im = svg.querySelector<SVGImageElement>('image.' + theme)!, n = (a: string) => +im.getAttribute(a)!;
  const art = await pic(im.dataset.src!);

  x.scale(OUT, OUT);
  x.fillStyle = p.s1; x.fillRect(0, 0, S.w, S.h);

  /* the place */
  const ground = S.h - S.band;
  x.save();
  x.translate(-S.x0 * S.k, ground - 930 * S.k); x.scale(S.k, S.k);
  if (art) { x.imageSmoothingQuality = 'high'; x.drawImage(art, n('x'), n('y'), n('width'), n('height')); }
  const into = (g: SVGGElement) => { const m = g.transform.baseVal.consolidate()?.matrix; if (m) x.transform(m.a, m.b, m.c, m.d, m.e, m.f); };
  const glow = (cx: number, cy: number, r: number) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(242,184,108,.55)'); g.addColorStop(1, 'rgba(242,184,108,0)');
    x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  };
  if (night) {
    x.save(); x.clip(new Path2D(svg.querySelector('clipPath path')!.getAttribute('d')!)); x.fillStyle = '#eef4fa';
    svg.querySelectorAll<SVGCircleElement>('.stars circle').forEach((s) => { x.globalAlpha = +(s.parentElement!.getAttribute('opacity') || 1); x.beginPath(); x.arc(s.cx.baseVal.value, s.cy.baseVal.value, s.r.baseVal.value, 0, 7); x.fill(); });
    x.restore();
  }
  svg.querySelectorAll<SVGGElement>('.lp').forEach((l) => {
    const plan = l.classList.contains('plan'), on = l.dataset.slug === e.slug;
    x.save(); into(l);
    if (night && !plan) glow(0, 0, on ? 40 : 22);
    x.globalAlpha = plan ? 0.7 : 1; x.fillStyle = plan ? '#9fb1bc' : '#f6c27a'; x.fillRect(-2, -3.25, 4, 6.5);
    x.restore();
  });
  const man = svg.querySelector<SVGGElement>('.walker')!;
  x.save(); into(man);
  if (night) glow(3.1, -7.2, 22);
  x.scale(0.2, 0.2);
  man.querySelectorAll<SVGPathElement>('path').forEach((q) => {
    const d = new Path2D(q.getAttribute('d')!), k = q.classList[0];
    x.globalAlpha = k === 'cast' ? 0.35 : k === 'rim' ? 0.85 : 1;
    if (k === 'bail') { x.strokeStyle = p.r4; x.lineWidth = 1; x.stroke(d); return; }
    x.fillStyle = k === 'rim' ? '#e9a75a' : k === 'flame' ? '#ffd08a' : p.r4; x.fill(d);
  });
  x.restore(); x.restore();

  /* the grass thins out into the paper */
  const from = ground - 62 * S.k, g = x.createLinearGradient(0, from, 0, ground + 40 * S.k);
  const [r0, g0, b0] = [1, 3, 5].map((i) => parseInt(p.paper.slice(i, i + 2), 16));
  [0, 0.16, 0.5, 0.84, 1].forEach((o, i) => g.addColorStop(i / 4, `rgba(${r0},${g0},${b0},${o})`));
  x.fillStyle = g; x.fillRect(0, from, S.w, S.h - from);

  /* the sentence, standing just above the shelf */
  x.textBaseline = 'alphabetic'; x.fillStyle = p.ink;
  const base = ground - (930 - 622) * S.k - (shape === 'wide' ? 46 : 62), lead = zh ? 1.38 : 1.1;
  let fs = S.size[zh ? 1 : 0], set: string[] = [];
  for (; ; fs -= 2) {
    font(zh ? 300 : 400, fs, zh ? 0.02 : -0.012);
    set = quote ? lines(x, say, S.text, say.length > 26) : even(x, say, S.text);
    if (fs <= 26 || set.length * fs * lead <= base - S.top) break;
  }
  // a last line of one short word: a slightly smaller size that brings it up is better
  if (!quote && set.length > 1 && x.measureText(set[set.length - 1]).width < 0.62 * Math.max(...set.map((l) => x.measureText(l).width)))
    for (let t = fs - 2; t >= fs * 0.8; t -= 2) {
      font(zh ? 300 : 400, t, zh ? 0.02 : -0.012);
      const less = even(x, say, S.text);
      if (less.length < set.length) { fs = t; set = less; break; }
    }
  font(zh ? 300 : 400, fs, zh ? 0.02 : -0.012);
  const high = base - (set.length - 1) * fs * lead;
  set.forEach((l, i) => x.fillText(l, S.m - (!i && quote ? x.measureText(l[0]).width * (zh ? 0.55 : 1) : 0), high + i * fs * lead));
  font(night ? 500 : 600, 27, 0.02); x.globalAlpha = night ? 0.82 : 0.95;
  x.fillText((/\d/.test(e.no) ? 'No.' + e.no + '\u2003' : '') + e.lens, S.m, high - fs * (zh ? 0.92 : 0.74) - 30);
  x.globalAlpha = 1;

  /* title, address, code */
  // every square of the code is a whole number of pixels
  const qr = qrcode(0, 'M'); qr.addData(e.url); qr.make();
  const N = qr.getModuleCount(), quiet = night ? 3 : 0, u = Math.floor(((shape === 'wide' ? 140 : 160) * OUT) / (N + 2 * quiet)) / OUT, q = u * (N + 2 * quiet);
  const px = (v: number) => Math.round(v * OUT) / OUT, foot = S.h - S.foot, qx = px(S.w - S.m - q);
  font(500, 25, 0.01); x.fillStyle = p.dim; x.fillText(e.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), S.m, foot);
  font(500, 35, 0); x.fillStyle = p.ink;
  const name = quote || e.line ? e.title : 'Whereismarx';
  even(x, name, (code ? qx - 48 : S.w - S.m) - S.m).slice(0, 2).reverse().forEach((l, i) => x.fillText(l, S.m, foot - 42 - i * 43));
  if (code) {
    const qy = px(foot + 6 - q);
    // light all round it, so that phones can read it: a tile at night, by day the paper itself, its edge lost in the grass
    x.fillStyle = PALETTE.day.paper;
    if (!night) { x.shadowColor = PALETTE.day.paper; x.shadowBlur = 40; }
    const rim = night ? 0 : 2 * u;
    for (let i = 0; i < (night ? 1 : 3); i++) x.fillRect(qx - rim, qy - rim, q + 2 * rim, q + 2 * rim);
    x.shadowBlur = 0; x.shadowColor = 'transparent'; x.fillStyle = PALETTE.day.ink;
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) if (qr.isDark(r, k)) x.fillRect(qx + (k + quiet) * u, qy + (r + quiet) * u, u, u);
  }
  c.remove();
  return c;
}

const blob = (c: HTMLCanvasElement, type: string) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), type, 0.93));
const dataUrl = (b: Blob) => new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(b); });

/* The panel: the card is there at once, in the light the reader is using; the words under it change it. */
export function cardPanel(e: Essay, quote: string, note: (t: string) => void): HTMLElement {
  let shape = (store('wim-card') as Shape) in SHAPES ? (store('wim-card') as Shape) : 'tall', theme: Theme = state.theme, code = store('wim-code') !== '0';
  let turn = 0, canvas: HTMLCanvasElement | null = null, file: File | null = null;
  const box = document.createElement('div'); box.className = 'cardbox';
  const stage = document.createElement('div'); stage.className = 'stage';
  const img = new Image(); img.alt = tx('Card: ', '卡片：') + (quote || e.line || e.title); stage.append(img);
  const bar = document.createElement('div'); bar.className = 'cbar';
  const act = document.createElement('div'); act.className = 'cact';
  box.append(stage, bar, act);

  const group = <T,>(label: string, items: [T, string][], now: () => T, set: (v: T) => void) => {
    const g = document.createElement('span'); g.className = 'pair'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
    const mark = () => [...g.children].forEach((b, i) => { b.classList.toggle('on', items[i][0] === now()); b.setAttribute('aria-pressed', String(items[i][0] === now())); });
    items.forEach(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { set(v); mark(); make(); }; g.append(b); });
    mark(); bar.append(g);
  };
  const i = e.zh ? 1 : 0;
  group<Shape>(tx('Shape', '形状'), (Object.keys(SHAPES) as Shape[]).map((s) => [s, SHAPES[s].name[i]]), () => shape, (v) => { shape = v; store('wim-card', v); });
  group<Theme>(tx('Light', '昼夜'), [['day', tx('Day', '昼')], ['night', tx('Night', '夜')]], () => theme, (v) => (theme = v));
  group<boolean>(tx('QR code', '二维码'), [[true, tx('QR code', '二维码')], [false, tx('None', '不带')]], () => code, (v) => { code = v; store('wim-code', v ? '1' : '0'); });

  const button = (t: string, f: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.disabled = true; b.onclick = f; act.append(b); return b; };
  button(tx('Save picture', '保存图片'), () => { const a = document.createElement('a'); a.href = URL.createObjectURL(file!); a.download = file!.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  if (navigator.clipboard && 'ClipboardItem' in window && matchMedia('(hover:hover)').matches)
    button(tx('Copy picture', '复制图片'), () => navigator.clipboard.write([new ClipboardItem({ 'image/png': blob(canvas!, 'image/png') })]).then(() => toast(tx('Picture copied', '图片已复制')), () => toast(tx('Could not copy; please save it instead', '没能复制，请改用保存'))));
  if ((navigator as any).canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }))
    button(tx('Send to…', '发送到…'), () => navigator.share({ files: [file!] }).catch(() => {}));

  async function make() {
    const me = ++turn, S = SHAPES[shape];
    stage.style.setProperty('--ar', String(S.w / S.h));
    note(S.use[i] + (matchMedia('(hover:none)').matches ? tx('. Or press and hold the picture to save it.', '。也可以长按图片保存。') : ''));
    const c = await draw(e, shape, theme, code, quote), b = await blob(c, 'image/jpeg'), u = await dataUrl(b);
    if (me !== turn) return; // another choice was made meanwhile
    canvas = c; file = new File([b], `whereismarx-${e.slug}-${shape}${e.zh ? '-zh' : ''}.jpg`, { type: 'image/jpeg' });
    img.src = u; stage.classList.add('ready');
    act.querySelectorAll('button').forEach((x) => (x.disabled = false));
  }
  make().catch(() => note(tx('The card could not be made. Please try again.', '卡片没有生成，请再试一次。')));
  return box;
}
