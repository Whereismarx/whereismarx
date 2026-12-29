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

- 文章：`src/content/essays/<文件夹名>/`（`index.yaml` 信息、`content.mdoc` 英文正文、`zh/content.mdoc` 中文正文）
- 图片：`public/images/essays/`
- 页面：`src/pages/`（首页 `index.astro`、文章 `[year]/[slug].astro`，中文版在 `zh/` 下，内容相同、关于 `about.astro`）
- 后台字段：`keystatic.config.tsx`
- 旧网站备份：`_old-site/`

## 一次性设置：让线上后台能用 GitHub 登录

1. 在这个文件夹里运行 `npm install`，再运行 `npm run setup-github`。
2. 浏览器打开 http://localhost:4321/keystatic → 用 GitHub 登录 → 按提示 **Create GitHub App**（Deployed URL 填 `https://whereismarx.com`），然后把 App 安装到 `Whereismarx/whereismarx` 仓库。
3. 完成后文件夹里会多出 `.env`（里面是密钥，不要发给任何人，也不会被提交）。把其中四项 `KEYSTATIC_GITHUB_CLIENT_ID`、`KEYSTATIC_GITHUB_CLIENT_SECRET`、`KEYSTATIC_SECRET`、`PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` 逐个添加到 Vercel → 项目 → Settings → Environment Variables，然后 Redeploy。
4. 如果登录时 GitHub 提示 redirect_uri 不匹配：GitHub App 设置里添加回调地址 `https://whereismarx.com/api/keystatic/github/oauth/callback`。
