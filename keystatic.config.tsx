import { config, collection, singleton, fields } from '@keystatic/core';
import { block, inline, mark } from '@keystatic/core/content-components';

/* ------------------------------------------------------------------
   Whereismarx — writing backend (Keystatic)
   Local:  npm run dev  →  http://localhost:4321/keystatic
   Online: https://whereismarx.com/keystatic  (GitHub login)
------------------------------------------------------------------- */

const LENSES = [
  { label: 'Desire 欲望 — psychoanalysis', value: 'Desire' },
  { label: 'Norm 规则 — law & social theory', value: 'Norm' },
  { label: 'Value 价值 — economics & finance', value: 'Value' },
  { label: 'Impermanence 无常 — Buddhist thought', value: 'Impermanence' },
  { label: 'Sign 符号 — cultural studies', value: 'Sign' },
  { label: 'Form 形式 — aesthetics', value: 'Form' },
] as const;

const svg = (d: string) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const IMAGE_DIR = { directory: 'public/images/essays', publicPath: '/images/essays/' };

/* Editor buttons shared by the English and the Chinese body */
const components = {
  note: mark({
    label: 'Margin note 批注',
    icon: svg('M4 4h16v12H8l-4 4z'),
    tag: 'span',
    className: 'ks-note',
    style: { background: 'rgba(130,140,150,.25)' },
    schema: {
      text: fields.text({ label: 'Note (shown in the margin)', multiline: true }),
    },
  }),
  cite: inline({
    label: 'Citation 引用',
    icon: svg('M7 7h4v4H7zM7 11c0 3-1 5-3 6M15 7h4v4h-4zM15 11c0 3-1 5-3 6'),
    schema: {
      source: fields.text({
        label: 'Reference in APA style',
        description: 'e.g. Odean, T. (1998). Are investors reluctant to realize their losses? The Journal of Finance, 53(5), 1775–1798. — Numbers are added automatically; the same reference used twice gets the same number.',
        multiline: true,
      }),
    },
    ContentView: (props) => <sup style={{ opacity: 0.6 }}>[ref]</sup>,
  }),
  math: block({
    label: 'Formula (block) 公式',
    icon: svg('M18 4H6l6 8-6 8h12'),
    schema: {
      tex: fields.text({ label: 'LaTeX', description: 'e.g. v(x)=x^{\\alpha}', multiline: true }),
    },
    ContentView: (props) => <pre style={{ margin: 0, opacity: 0.8 }}>{'∑  ' + props.value.tex}</pre>,
  }),
  m: inline({
    label: 'Formula (inline) 行内公式',
    icon: svg('M18 4H6l6 8-6 8h12'),
    schema: {
      tex: fields.text({ label: 'LaTeX' }),
    },
    ContentView: (props) => <code>{props.value.tex}</code>,
  }),
  figure: block({
    label: 'Figure 图片',
    icon: svg('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6'),
    schema: {
      src: fields.image({ label: 'Image', ...IMAGE_DIR, validation: { isRequired: true } }),
      size: fields.select({
        label: 'Size',
        options: [
          { label: 'Small — floats right, text wraps around it', value: 'small' },
          { label: 'Full — the width of the text column', value: 'full' },
        ],
        defaultValue: 'full',
      }),
      tone: fields.select({
        label: 'Kind',
        description: 'Chart: a diagram on a white background; it is recoloured to sit quietly in night mode. Photo: shown exactly as it is.',
        options: [
          { label: 'Chart / diagram 图表', value: 'chart' },
          { label: 'Finished chart, colours kept 成品图表（保留原色）', value: 'sheet' },
          { label: 'Photo 照片', value: 'photo' },
        ],
        defaultValue: 'chart',
      }),
      caption: fields.text({ label: 'Caption', multiline: true }),
      alt: fields.text({ label: 'Alt text (describes the image for screen readers)' }),
    },
    ContentView: (props) => (
      <div style={{ fontSize: 13, opacity: 0.75 }}>
        {(props.value.size === 'small' ? '▧ small, text wraps' : '▭ full width') + (props.value.caption ? ' — ' + props.value.caption : '')}
      </div>
    ),
  }),
};

const body = (label: string) =>
  fields.markdoc({
    label,
    components,
    options: {
      heading: [2, 3, 4],
      image: IMAGE_DIR,
      table: true,
      codeBlock: false,
    },
  });

export default config({
  // Online (and with `npm run setup-github`) the content is saved to GitHub; `npm run dev` edits local files.
  storage: import.meta.env.PROD || import.meta.env.MODE === 'github'
    ? { kind: 'github', repo: 'Whereismarx/whereismarx' }
    : { kind: 'local' },
  ui: {
    brand: { name: 'Whereismarx' },
    navigation: { Writing: ['essays'], Site: ['about'] },
  },
  collections: {
    essays: collection({
      label: 'Essays 文章',
      slugField: 'title',
      path: 'src/content/essays/*/',
      format: { data: 'yaml' },
      entryLayout: 'content',
      columns: ['title', 'status', 'date'],
      schema: {
        title: fields.slug({
          name: { label: 'Title', validation: { isRequired: true } },
          slug: { label: 'Folder 文件夹名', description: 'Only the name of the folder the essay is kept in. 只是存放用的文件夹名，不是网址。' },
        }),
        link: fields.text({
          label: 'Short title for the link 链接短标题',
          description: 'whereismarx.com/<year of Date>/<this>, e.g. 2026/at-whose-cost. Two to five English words, lower case, joined by hyphens. Decide it before publishing and leave it, and the year of the date, alone afterwards. Empty = the folder name. 发布前定好，发布后不要改；日期的年份也不要改。',
          validation: { pattern: { regex: /^([a-z0-9]+(-[a-z0-9]+)*)?$/, message: 'Lower-case letters, digits and single hyphens only 只能用小写字母、数字和短横线' } },
        }),
        question: fields.text({
          label: 'Topic sentence',
          description: 'The hook question shown large on the homepage and under the title.',
          multiline: true,
        }),
        status: fields.select({
          label: 'Status',
          description: 'Draft: hidden. Published: live. Forthcoming: listed in the archive as “···”, not readable yet.',
          options: [
            { label: 'Draft 草稿', value: 'draft' },
            { label: 'Published 已发布', value: 'published' },
            { label: 'Forthcoming 待写', value: 'forthcoming' },
          ],
          defaultValue: 'draft',
        }),
        date: fields.date({ label: 'Date', description: 'Publication date. Archive numbers follow this order.' }),
        revised: fields.date({ label: 'Revised (optional)' }),
        mainLens: fields.select({ label: 'Main lens 主视角', options: LENSES, defaultValue: 'Desire' }),
        secondaryLenses: fields.multiselect({ label: 'Secondary lenses 辅视角', options: LENSES }),
        original: fields.select({
          label: 'Written in 原文语言',
          description: 'The other language is marked as a translation. 另一种语言会标明是译文。',
          options: [
            { label: 'English 英文', value: 'en' },
            { label: 'Chinese 中文', value: 'zh' },
          ],
          defaultValue: 'en',
        }),
        fiction: fields.checkbox({ label: 'Fiction † 虚构', defaultValue: false }),
        citeStyle: fields.select({
          label: 'Citation style 引用方式',
          description: 'References: a source cited twice keeps one number. Footnotes: every citation gets its own number, in order (write a repeat as “Author (year), note 10.”).',
          options: [
            { label: 'References 参考文献（同一出处同一编号）', value: 'references' },
            { label: 'Footnotes 脚注（每处引用单独编号）', value: 'footnotes' },
          ],
          defaultValue: 'references',
        }),
        related: fields.array(
          fields.object({
            essay: fields.relationship({ label: 'Essay', collection: 'essays' }),
            type: fields.select({
              label: 'Relation',
              options: [
                { label: 'extends 延伸', value: 'extends' },
                { label: 'contrasts 对照', value: 'contrasts' },
                { label: 'responds 回应', value: 'responds' },
                { label: 'context 背景', value: 'context' },
              ],
              defaultValue: 'extends',
            }),
          }),
          {
            label: 'Related essays',
            description: 'Strong links you choose. Essays sharing a lens are linked automatically.',
            itemLabel: (p) => (p.fields.essay.value || '—') + ' · ' + p.fields.type.value,
          }
        ),
        content: body('Body (English)'),
        zh: fields.object(
          {
            title: fields.text({ label: '中文标题' }),
            question: fields.text({ label: '中文引子句', multiline: true }),
            content: body('中文正文（AI 翻译后粘贴；留空则显示英文原文）'),
          },
          { label: '中文版 Chinese version' }
        ),
      },
    }),
  },
  singletons: {
    about: singleton({
      label: 'About 关于页',
      path: 'src/content/about',
      format: { data: 'yaml' },
      schema: {
        question: fields.text({ label: 'Question (English)' }),
        questionZh: fields.text({ label: '引子句（中文）' }),
        email: fields.text({ label: 'Contact email (optional, leave empty to hide)' }),
      },
    }),
  },
});
