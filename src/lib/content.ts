import { createReader } from '@keystatic/core/reader';
import keystaticConfig from '../../keystatic.config';
import { renderBody, hasBody, type Rendered } from './render';

export const LENSES = ['Desire', 'Norm', 'Value', 'Impermanence', 'Sign', 'Form'] as const;
export type Lens = (typeof LENSES)[number];
export const LZ: Record<string, string> = { Desire: '欲望', Norm: '规则', Value: '价值', Impermanence: '无常', Sign: '符号', Form: '形式' };
export const REL_ZH: Record<string, string> = { extends: '延伸', contrasts: '对照', context: '背景', responds: '回应', shares: '同一视角' };

export type Essay = {
  slug: string; // the folder it is kept in
  path: string; // its address: year and short title, e.g. /2026/at-whose-cost
  title: string;
  question: string;
  status: 'draft' | 'published' | 'forthcoming';
  date: string; // YYYY-MM-DD or ''
  revised: string;
  main: string;
  secondary: string[];
  original: 'en' | 'zh'; // the language it was written in
  fiction: boolean;
  footnotes: boolean;
  links: { slug: string; type: string }[];
  zhTitle: string;
  zhQuestion: string;
  no: string;
  readable: boolean;
  en: Rendered | null;
  zh: Rendered | null;
};

const reader = createReader(process.cwd(), keystaticConfig);
let cache: Promise<Essay[]> | null = null;

/** All essays visible on the site (drafts only appear while previewing locally). */
export function getEssays(): Promise<Essay[]> {
  if (import.meta.env.DEV) return load(); // always fresh while previewing
  if (!cache) cache = load();
  return cache;
}

async function load(): Promise<Essay[]> {
  const showDrafts = import.meta.env.DEV;
  const all = await reader.collections.essays.all();
  const out: Essay[] = [];
  for (const { slug, entry: e } of all) {
    const status = (e.status || 'draft') as Essay['status'];
    if (status === 'draft' && !showDrafts) continue;
    const enDoc = (await e.content()).node;
    const zhDoc = (await e.zh.content()).node;
    const readable = status !== 'forthcoming';
    out.push({
      slug,
      path: '/' + ((e.date || '').slice(0, 4) || 'undated') + '/' + ((e as any).link?.trim() || slug),
      title: e.title || slug,
      question: (e.question || '').trim(),
      status,
      date: e.date || '',
      revised: e.revised || '',
      main: e.mainLens || 'Desire',
      secondary: ((e.secondaryLenses || []) as string[]).filter((l) => l !== e.mainLens),
      original: (e as any).original === 'zh' ? 'zh' : 'en',
      fiction: !!e.fiction,
      footnotes: (e as any).citeStyle === 'footnotes',
      links: (e.related || []).filter((r: any) => r.essay).map((r: any) => ({ slug: r.essay as string, type: r.type as string })),
      zhTitle: (e.zh.title || '').trim(),
      zhQuestion: (e.zh.question || '').trim(),
      no: '',
      readable,
      en: readable && hasBody(enDoc) ? renderBody(enDoc, 'en', (e as any).citeStyle === 'footnotes') : null,
      zh: readable && hasBody(zhDoc) ? renderBody(zhDoc, 'zh', (e as any).citeStyle === 'footnotes') : null,
    });
  }
  // archive numbers follow publication date
  out
    .filter((a) => a.status === 'published')
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.slug < b.slug ? -1 : 1))
    .forEach((a, k) => (a.no = String(k + 1).padStart(3, '0')));
  out.forEach((a) => {
    if (a.status === 'forthcoming') a.no = '···';
    if (a.status === 'draft') a.no = 'd';
  });
  // what is still to be written first, then the newest
  out.sort((a, b) => {
    const fa = a.status === 'forthcoming' ? 0 : 1, fb = b.status === 'forthcoming' ? 0 : 1;
    if (fa !== fb) return fa - fb;
    return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
  });
  return out;
}

/** one page for every essay that can be read */
export const essayPaths = async () =>
  (await getEssays()).filter((a) => a.status !== 'forthcoming').map((a) => {
    const [, year, slug] = a.path.split('/');
    return { params: { year, slug }, props: { slug: a.slug } };
  });

export const weight = (a: Essay, l: string) => (a.main === l ? 2 : a.secondary.includes(l) ? 1 : 0);
export const lensesOf = (a: Essay) => [a.main, ...a.secondary];

/** Strong links (chosen by hand) work in both directions. */
export function strongLinks(list: Essay[]) {
  const m = new Map<string, Map<string, string>>();
  list.forEach((a) => m.set(a.slug, new Map()));
  list.forEach((a) =>
    a.links.forEach(({ slug, type }) => {
      if (!m.has(slug) || slug === a.slug) return;
      m.get(a.slug)!.set(slug, type);
      if (!m.get(slug)!.has(a.slug)) m.get(slug)!.set(a.slug, type);
    })
  );
  return m;
}

/** Strong links first, then essays that share lenses (the main lens counts double). */
export function relatedFor(a: Essay, list: Essay[], max = 4) {
  const strong = strongLinks(list).get(a.slug)!;
  const res: { e: Essay; type: string }[] = [];
  strong.forEach((type, slug) => {
    const e = list.find((x) => x.slug === slug);
    if (e) res.push({ e, type });
  });
  const weak = list
    .filter((b) => b.slug !== a.slug && !strong.has(b.slug) && b.status !== 'draft')
    .map((b) => ({ b, s: LENSES.reduce((s, l) => s + weight(a, l) * weight(b, l), 0) }))
    .filter((x) => x.s >= 2)
    .sort((x, y) => y.s - x.s || (x.b.date < y.b.date ? 1 : -1));
  for (const { b } of weak) {
    if (res.length >= max) break;
    res.push({ e: b, type: 'shares' });
  }
  return res.slice(0, Math.max(max, strong.size));
}

export const ym = (d: string) => (d ? d.slice(0, 7).replace('-', '.') : '');
export const ymd = (d: string) => (d ? d.replace(/-/g, '.') : '');

export async function getAbout() {
  const a = await reader.singletons.about.read();
  return {
    question: a?.question || 'Where is Marx? Usually asleep. Otherwise, here.',
    questionZh: a?.questionZh || 'Marx 在哪？通常在睡觉；醒着的时候，在这里。',
    email: (a?.email || '').trim(),
  };
}
