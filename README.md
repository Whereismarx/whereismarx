# Whereismarx

whereismarx.com 的源代码。Astro 7 + Keystatic，部署在 Vercel。

## 日常写作（不用碰代码）

1. 打开 **https://whereismarx.com/keystatic** ，用 GitHub 登录。
2. 左侧 **Essays 文章** → 右上角 **Add**（新建）或点开已有文章。
3. 填标题、引子句（Topic sentence）、日期、主视角/辅视角，写正文。
   - 编辑器工具栏右侧 **＋** 里有：批注（先选中文字再点 Margin note）、引用（APA）、图片、公式。
   - 二级标题（Heading 2）会自动进入左侧目录并编号。
4. 中文版：在 **中文版 Chinese version** 里粘贴标题、引子句和正文。留空则网站显示英文原文并提示。
5. **Status** 选 Published → 点 **Save**。大约 1–2 分钟后网站自动更新。
   - Draft：不公开；Forthcoming：在目录里显示为 ···，不可阅读。

## 本地预览（可选）

```
npm install
npm run dev
```
打开 http://localhost:4321 （本地会显示草稿），后台在 http://localhost:4321/keystatic 。

## 文件在哪

- 文章：`src/content/essays/<网址>/`（`index.yaml` 信息、`content.mdoc` 英文正文、`zh/content.mdoc` 中文正文）
- 图片：`public/images/essays/`
- 页面：`src/pages/`（首页 `index.astro`、文章 `essays/[slug].astro`、关于 `about.astro`）
- 后台字段：`keystatic.config.tsx`
- 旧网站备份：`_old-site/`
