/* The address says which language a page opens in: Chinese under /zh, English without it. Used by pages and scripts alike. */
export type Lang = 'en' | 'zh';
export const langOf = (path: string): Lang => (/^\/zh(\/|$)/.test(path) ? 'zh' : 'en');
/** the address without its language */
export const bare = (path: string) => path.replace(/^\/zh(?=\/|$)/, '') || '/';
export const inLang = (path: string, l: Lang) => (l === 'zh' ? '/zh' + (bare(path) === '/' ? '' : bare(path)) : bare(path));
