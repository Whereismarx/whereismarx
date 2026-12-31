import Markdoc from '@markdoc/markdoc';
const { Tag } = Markdoc;
import type { Config, Node, RenderableTreeNode } from '@markdoc/markdoc';
import katex from 'katex';
import { existsSync, readFileSync } from 'node:fs';

/** Pixel size of a PNG/JPEG in /public, so the page does not jump while pictures load. */
function sizeOf(src: string): { width: number; height: number } | {} {
  try {
    const b = readFileSync('public' + decodeURI(src));
    if (b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    if (b.readUInt16BE(0) === 0xffd8)
      for (let i = 2; i < b.length; ) {
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
        i += 2 + b.readUInt16BE(i + 2);
      }
  } catch {}
  return {};
}

export type Lang = 'en' | 'zh';
export type Rendered = {
  html: string;
  heads: { id: string; text: string; num: string }[];
  notes: { id: string; text: string }[];
  refs: string[];
  words: number;
  chars: number;
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
const HAN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十'];

const textOf = (n: Node): string => {
  let s = '';
  for (const c of n.walk()) if (c.type === 'text' && typeof c.attributes.content === 'string') s += c.attributes.content;
  return s;
};

/** Notes and references are plain text with [links](https://…) and *italics*. */
export const small = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/\[([^[\]]+)\]\((https?:[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;)])/g, (_, w, u, bare) => `<a href="${u || bare}" target="_blank" rel="noopener">${w || bare}</a>`)
    .replace(/\*([^*]+)\*/g, '<i>$1</i>');

/** Is there anything written in this body? */
export const hasBody = (doc: Node | undefined | null) =>
  !!doc && (doc.children || []).some((c) => c.type === 'tag' || textOf(c).trim().length > 0);

/**
 * Render one language's body to HTML at build time.
 * Citations are numbered by first appearance (the same text = the same number),
 * margin notes get ids, level-2 headings feed the section index,
 * formulas are rendered with KaTeX.
 */
export function renderBody(doc: Node, lang: Lang, footnotes = false): Rendered {
  const p = lang === 'zh' ? 'z' : '';
  const refs: string[] = [];
  const refNo = new Map<string, number>();
  // footnote style: every citation gets its own number, in order of appearance
  const citeNos: number[] = [];
  let cN = 0;
  const seen = new Set<number>();
  // Markdoc copies nodes before transforming, so ids are handed out by order of appearance
  let hN = 0, nN = 0, fN = 0;
  const notes: Rendered['notes'] = [];
  const heads: Rendered['heads'] = [];

  for (const n of doc.walk()) {
    if (n.type === 'tag' && n.tag === 'cite') {
      const s = String(n.attributes.source || '').trim();
      if (!s) continue;
      if (footnotes) {
        refs.push(s);
        citeNos.push(refs.length);
      } else if (!refNo.has(s)) {
        refs.push(s);
        refNo.set(s, refs.length);
      }
    } else if (n.type === 'tag' && n.tag === 'note') {
      const id = p + 'n' + (notes.length + 1);
      notes.push({ id, text: String(n.attributes.text || '') });
    } else if (n.type === 'heading' && n.attributes.level === 2) {
      const k = heads.length;
      const id = p + 's' + (k + 1);
      heads.push({ id, text: textOf(n), num: lang === 'zh' ? HAN[k] || String(k + 1) : (ROMAN[k] || String(k + 1)) + '.' });
    }
  }

  const raw: string[] = [];
  const rawTok = (html: string) => {
    raw.push(html);
    return '\u0000' + (raw.length - 1) + '\u0000';
  };
  const tex = (s: string, display: boolean) =>
    rawTok(katex.renderToString(String(s || ''), { displayMode: display, throwOnError: false, output: 'html' }));

  /* A formula on its own lines. Statements set side by side (\qquad) become separate pieces, which go under one another
     where the column is narrow. Within a piece a line may turn after = or + and between words, never inside a bracket. */
  const formula = (src: string) => {
    const s = String(src || '');
    const parts: string[] = [''];
    const add = (t: string) => (parts[parts.length - 1] += t);
    const CLOSE: Record<string, string> = { '(': ')', '[': ']' };
    for (let i = 0, deep = 0; i < s.length; i++) {
      const rest = s.slice(i);
      if (!deep && rest.startsWith('\\qquad')) { parts.push(''); i += 5; continue; }
      const words = !deep && rest.match(/^\\text\{([^{}$]*)\}/);
      if (words) { add(words[1].split(/(?<= )(?=\S)/).map((w) => '\\text{' + w + '}').join('\\allowbreak ')); i += words[0].length - 1; continue; }
      if (!deep && CLOSE[s[i]] && !/\\([bB]igg?|left|right)$/.test(s.slice(0, i))) {
        let j = i, d = 0;
        for (; j < s.length; j++) { if (CLOSE[s[j]]) d++; else if (/[)\]]/.test(s[j]) && !--d) break; }
        const inner = s.slice(i, j + 1);
        if (!d && inner.length < 60 && !inner.includes('\\text')) { add('\\mathopen{}{' + inner + '}'); i = j; continue; }
      }
      if (s[i] === '\\') { add(s.slice(i, i + 2)); i++; continue; }
      if (s[i] === '{') deep++;
      if (s[i] === '}') deep--;
      add(s[i]);
    }
    return parts.map((t) => tex(t, true)).join('');
  };

  const figure = (n: Node, src: string, alt: string, caption: string, size: string, tone = 'chart') => {
    const img = (s: string, more = {}) => new Tag('img', { src: s, alt: alt || caption || '', loading: 'lazy', decoding: 'async', ...sizeOf(s), ...more });
    // a chart drawn twice, name.png for day and name-night.png for night, shows the one that fits; others are recoloured by the page
    const dark = src.replace(/(\.\w+)$/, '-night$1');
    const duo = tone === 'chart' && dark !== src && existsSync('public' + decodeURI(dark));
    const kids: RenderableTreeNode[] = tone === 'sheet' ? [new Tag('div', { class: 'on' }, [img(src)])] : duo ? [img(src, { class: 'd' }), img(dark, { class: 'n' })] : [img(src)];
    // a figure without a caption (e.g. a cover picture) is shown without a number
    if (caption) {
      // an essay that numbers its own figures (2a, 2b …) writes the number at the head of the caption
      const own = caption.match(/^(?:Figure|Fig\.?|图)\s*(\d+[a-z]?)[.。:：]?\s+/);
      const no = own ? own[1] : ++fN;
      kids.push(new Tag('figcaption', {}, [new Tag('span', { class: 'lab' }, [(lang === 'zh' ? '图 ' : 'Fig. ') + no]), own ? caption.slice(own[0].length) : caption]));
    }
    return new Tag('figure', { class: 'zoom ' + (size === 'small' ? 'side' : 'full') + (tone === 'photo' ? ' photo' : tone === 'sheet' ? ' sheet' : duo ? ' duo' : ' chart'), tabindex: '0' }, kids);
  };

  const config: Config = {
    nodes: {
      document: { transform: (n, c) => n.transformChildren(c) as any },
      heading: {
        transform(n, c) {
          const kids = n.transformChildren(c);
          const lv = Number(n.attributes.level) || 2;
          if (lv === 2) {
            const h = heads[hN++];
            if (!h) return new Tag('h2', {}, kids);
            return new Tag('h2', { id: h.id }, [new Tag('span', { class: 'n' }, [h.num]), ...kids]);
          }
          return new Tag('h' + Math.min(Math.max(lv, 3), 4), {}, kids);
        },
      },
      paragraph: {
        transform(n, c) {
          const kids = n.transformChildren(c);
          const out: RenderableTreeNode[] = [new Tag('p', {}, kids)];
          for (const x of n.walk())
            if (x.type === 'tag' && x.tag === 'note')
              out.push(
                new Tag('aside', { class: 'mobnote' }, [
                  new Tag('span', { class: 'lab' }, [lang === 'zh' ? '批注' : 'Note']),
                  rawTok(small(String(x.attributes.text || ''))),
                ])
              );
          return out as any;
        },
      },
      image: {
        attributes: { src: { type: String }, alt: { type: String }, title: { type: String } },
        transform(n) {
          const a = n.attributes;
          return figure(n, a.src, a.alt, a.title || '', 'full');
        },
      },
      link: {
        attributes: { href: { type: String }, title: { type: String } },
        transform(n, c) {
          const href = String(n.attributes.href || '');
          const ext = /^https?:\/\//.test(href) && !href.includes('whereismarx.com');
          return new Tag('a', ext ? { href, target: '_blank', rel: 'noopener' } : { href }, n.transformChildren(c));
        },
      },
    },
    tags: {
      note: {
        attributes: { text: { type: String } },
        transform(n, c) {
          const note = notes[nN++];
          return new Tag('span', { class: 'na', 'data-note': note ? note.id : '' }, n.transformChildren(c));
        },
      },
      cite: {
        selfClosing: true,
        inline: true,
        attributes: { source: { type: String } },
        transform(n) {
          const src = String(n.attributes.source || '').trim();
          const k = footnotes ? (src ? citeNos[cN++] : 0) : refNo.get(src);
          if (!k) return '';
          const first = !seen.has(k);
          seen.add(k);
          return new Tag('a', { class: 'ref', href: '#' + p + 'r' + k, ...(first ? { id: p + 'c' + k } : {}) }, [String(k)]);
        },
      },
      math: {
        selfClosing: true,
        attributes: { tex: { type: String } },
        transform(n) {
          return new Tag('div', { class: 'eq' }, [formula(n.attributes.tex)]);
        },
      },
      m: {
        selfClosing: true,
        inline: true,
        attributes: { tex: { type: String } },
        transform(n) {
          return new Tag('span', { class: 'im' }, [tex(n.attributes.tex, false)]);
        },
      },
      figure: {
        selfClosing: true,
        attributes: { src: { type: String }, size: { type: String }, caption: { type: String }, alt: { type: String }, tone: { type: String } },
        transform(n) {
          const a = n.attributes;
          let src = String(a.src || '');
          if (src && !src.startsWith('/') && !/^https?:/.test(src)) src = '/images/essays/' + src;
          return figure(n, src, a.alt, a.caption, a.size, a.tone || 'chart');
        },
      },
    },
  };

  const tree = Markdoc.transform(doc as any, config);
  let html = Markdoc.renderers.html(tree);
  html = html.replace(/(<\/a>)<a class="ref"/g, '$1<a class="ref also"'); // two references side by side
  html = html.replace(/\u0000(\d+)\u0000/g, (_, i) => raw[Number(i)]);

  const plain = textOf(doc);
  return {
    html,
    heads,
    notes,
    refs,
    words: (plain.match(/[A-Za-z0-9\u00C0-\u024F’'-]+/g) || []).length,
    chars: (plain.match(/[\u3400-\u9fff]/g) || []).length,
  };
}
