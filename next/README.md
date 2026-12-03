# BlogVuePress · 流光·曦（Astro 重写版）

原 VuePress 博客的重写实现。技术栈为 **Astro 7 静态构建 + Vue 无关的原生素材**，浅色为默认主题、可一键切换深色，首页按「流光」方案重新编排，并预留了工具挂载接口。

> 本目录位于 git 分支 `redesign/astro-v2`。原 VuePress 源码在 `main` 分支与仓库根目录，**未做任何改动**。

---

## 快速开始

```bash
cd next
npm install
npm run migrate        # 仅首次迁移用！从 ../docs 生成 76 篇并校验 urls.txt 短码
npm run dev            # http://localhost:4321/BlogVuePress/ （写文章时边写边看）
npm run build          # 产物 dist/
npm run preview        # 预览构建产物
```

`npm run dev` / `npm run build` 都会先执行 `scripts/sync-tools.mjs`，**不会**执行 `migrate.mjs`——后者是一次性迁移旧站用的，日常更新别跑。

---

## 日常更新内容

### 发一篇新文章

1. 在 `src/content/posts/` 新建 `<短码>.md`。短码是 **6 位小写十六进制**（如 `3f7ac2`），不能与已有文章重名（当前 77 篇）；文件名、`code`、`permalink` 三者必须一致。
2. 写 frontmatter。必填 `title / date / code / permalink / section`；其余字段 schema 有默认值，但建议补齐 `tags`（决定标签页）、`sortKey`（决定文章页前后篇顺序）、`excerpt`（决定列表与 RSS 摘要）。**新写或修订过的文章要填 `updated`，否则不会进首页「近期更新」**：

   ```yaml
   ---
   title: "文章标题"
   date: "2026-11-14 09:30:00"
   code: "3f7ac2"
   permalink: "/pages/3f7ac2/"
   section: "技术文档"
   sortKey: "99.新栏目/文章标题.md"
   categories: ["技术文档"]
   tags: ["Astro", "静态站"]
   words: 1200
   excerpt: "一句话摘要"
   updated: "2026-11-14 09:30:00"
   ---
   ```

3. **短码一旦发布就不要改**：URL 会被搜索引擎收录，sitemap / RSS / 全文索引都按它生成。只改标题或正文，直接改 md 即可。
4. 本地看效果：`npm run dev`（热更新）或 `npm run build && npm run preview`（看构建产物）。
5. 提交：`git add src/content/posts/3f7ac2.md && git commit`。

**已按此流程加入的第一篇新文**：`c8f3a1.md`《中秋游漫山花溪谷》，归入「散文随笔」，`sortKey` 排在该分区末尾。后续沿用这几条约定：

- 日期取可核实的归档时间，不推测写作日期；原站 76 篇的日期是导入标记，两者含义不同，归档页已分开说明。
- `words` 填正文可见汉字数（本篇 94）；迁移的 76 篇沿用旧口径（汉字 + 链接词元），带外链图的文章会偏高，两种口径不要直接比较。
- 图片沿用原外链地址，发布前逐张确认可访问；本站没有图床，别把本地绝对路径写进 md。
- 正文里与 `title` 重复的一级标题要删掉，页面模板已渲染 h1；其余正文保持原样。
- `updated` 只给真正新写或修订过的文章填，格式与 `date` 一致。原站迁入的 76 篇没有这个字段——它们的 `date` 是归档标记，若按 `date` 排「近期更新」，会把 2023 年的旧笔记冒充成新内容。以后改动某篇旧文，补一个 `updated` 就能让它重新出现在首页板块（最多显示 4 篇，按时间降序）。

### 改其它地方

| 想改什么 | 改哪个文件 | 之后 |
|---|---|---|
| 首页文案 / hero / 统计 | `src/pages/index.astro`、`src/styles/global.css` | `npm run build` |
| 主题配色、深浅两套色值 | `src/styles/global.css` 的 `:root` 与 `[data-theme="dark"]` | `npm run build` |
| 工具列表、挂新工具 | `src/data/tools.json`（`page` 模式另建 `src/pages/tools/<id>.astro`） | `npm run build` |
| KeyEcho 详情页正文 | `src/pages/tools/keyecho.astro` | `npm run build` |
| 导航项 / 站点名 / SEO | `src/layouts/BaseLayout.astro` | `npm run build` |
| 关于页 | `src/pages/about.astro` | `npm run build` |

### 发布上线（已打通）

1. 本地 `npm run build` + `npm run preview` 确认无误，提交到当前分支。
2. 推代码：先试普通 `git push`（本机代理**有时**会掐断 `github.com` 的 smart-HTTP，失败再走 Git Data API）。
3. **代码分支 ≠ 线上页面**。GitHub Pages 的发布源是 `gh-pages` 分支根目录的静态产物，没有自动构建，推代码不会更新线上。要发布，在仓库根执行 `python utils/deploy_api.py`（或 `npm run deploy:api`），把 `next/dist` 全量推到 `gh-pages`。
4. 部署脚本的 `DIST` 已指向 `next/dist`，commit message 为动态时间戳；旧版发布提交保留，需要回滚时把 `gh-pages` 的 ref 指回去即可。
5. 发布后确认 Pages 构建状态为 `built`，再逐页验收线上（本地预览通过不代表线上通过，尤其外链图片的 Referer 不同）。

---

## 目录

```
next/
├─ astro.config.mjs          site + base('/BlogVuePress/') + sitemap + Shiki
├─ src/
│  ├─ content.config.ts      posts collection schema
│  ├─ content/posts/*.md     77 篇，文件名即 6 位短码
│  ├─ data/tools.json        工具注册表（唯一数据源）
│  ├─ data/tools.index.json  sync-tools 生成，勿手改
│  ├─ layouts/BaseLayout.astro  SEO / 导航 / 主题 / 搜索 / PWA 挂载点
│  ├─ pages/
│  │  ├─ index.astro         首页（流光·曦）
│  │  ├─ pages/[code].astro  文章页，URL = /pages/<code>/
│  │  ├─ categories / tags / tags/[tag] / archives
│  │  ├─ tools.astro         工具入口 + 接口契约
│  │  ├─ tools/keyecho.astro  KeyEcho 站内详情页（mode: page）
│  │  ├─ about / 404
│  │  ├─ rss.xml.js          RSS
│  │  └─ search-index.json.js 正文全文索引
│  └─ styles/global.css      主题令牌 + 全站样式 + 动效
├─ public/
│  ├─ js/site.js             主题 / 搜索 / 代码增强 / 动效 / TOC / 灯箱
│  ├─ js/tool-bridge.js      工具侧引入的 ~40 行通信桥
│  ├─ tools/<id>/index.html  embed 工具产物（当前无 embed 工具）
├─ dev-assets/bridge-demo/   接口自检台，仅本地开发用，不随站点发布
│  ├─ sw.js / manifest.webmanifest / icon.svg / robots.txt
│  └─ media/                 迁移图片 + keyecho/ 界面截图
└─ scripts/
   ├─ migrate.mjs            76 篇迁移 + 短码校验 + 迁移报告
   ├─ sync-tools.mjs         工具注册表校验 + 索引生成
   ├─ migration-report.json  迁移验收报告
   └─ tools-report.json      工具校验报告
```

---

## 功能承接

| 原站能力 | 重写后 |
|---|---|
| 目录即分类、自动侧边栏 | `categories.astro` 按分区分组；文章页右侧 TOC 由 headings 生成并滚动高亮 |
| 标签页 / 归档页 | 标签由规则补齐（18 个），归档按日期 + 分区两条线索 |
| 标题搜索 | **正文全文搜索**：`search-index.json`（标题 + 正文 + 代码块标识符），按 `/` 打开 |
| 代码行号 / 复制 / 超长折叠 | `site.js` + CSS counter，Shiki 高亮，语言标识已规范化 |
| 多语言代码块切换 / tabs / MathJax | 未接。原文无 tabs；`$...$` 全是 JSP EL 表达式与 Java 内部类符号，没有 LaTeX 公式，接 KaTeX 会误渲染中文 |
| 图片懒加载 / 点击放大 | `loading` + lightbox |
| 字数 / 阅读时长 | 构建时统计，文章页展示 |
| 浏览量 / 访问排名（busuanzi） | 改为自建 Cloudflare 计数：文章页显示阅读量，首页显示累计浏览 / 今日浏览 / 独立访客；不加载第三方外链脚本 |
| PWA / 新内容提示 | `sw.js` network-first + 离线回退；仅在 `npm run build` 产物中注册 |
| sitemap / robots / canonical / RSS | 全部保留，sitemap 由 `@astrojs/sitemap` 生成 |
| 百度统计 / 站点验证 | 沿用原站真实 ID，**仅生产构建加载**，本地预览不污染统计 |
| 响应式导航 | 断点 1024 / 768 / 640；顶部导航在 ≤768px 隐藏，改由汉堡按钮展开抽屉（原站阈值是 1360px，新版按内容实际溢出点重定） |
| GitHub 编辑链接 | 未接，可由文章页 `code` 拼出 |
| `deploy_api.py`（Git Data API） | `DIST` 已指向 `next/dist`；api 调用改用 curl 并带断点缓存，发布到 `gh-pages` 分支 |

## 浏览量计数（Cloudflare）

代码位置：仓库根目录 `counter-worker/`；前端脚本：`public/js/view-counter.js`。

计数核心用 SQLite-backed Durable Object，不用 Workers KV。原因是 KV 免费版每天只有 1,000 次写入，会把 PV 卡在 1,000/天；Durable Object 可以原子累加，免费计划同样支持，且无需手动建 KV namespace。

部署步骤：

1. 打开 `https://dash.cloudflare.com/` 注册/登录，Free 计划即可，不需要升级或绑卡。
2. 在本机执行：

   ```bash
   cd counter-worker
   npm install
   npx wrangler login
   npm run deploy
   ```

3. 部署完成后得到 `https://blog-view-counter.<你的子域>.workers.dev`，接口地址是它后面加 `/count`。
4. 在 `next/` 把 `.env.example` 复制为 `.env`，填入：

   ```bash
   PUBLIC_VIEW_COUNTER_URL=https://blog-view-counter.<你的子域>.workers.dev/count
   ```

5. 执行 `npm run build`，发布 `next/dist`。未配置该变量时前端不会发请求，本地预览不会污染数据。

计数口径：PV 每次正式页面加载 +1；UV 用本地随机 ID 去重，24 小时内只算一次；日期按 Asia/Shanghai 归日；接口失败时隐藏数字位，不显示假数字。CORS 默认只放行 `https://zhangchang47.github.io` 与本地 4321 端口，如需追加域名，在 Worker 环境里设置 `ALLOWED_ORIGINS`，多个域名用逗号分隔。

---

## 主题系统

所有颜色定义在 `global.css` 的 `:root`，`html[data-theme="dark"]` **只覆写变量、不覆写规则**。切换逻辑在 `site.js`：圆形揭示动画、`localStorage` 记忆、未手动选择时跟随 `prefers-color-scheme`。

玻璃拟态只用于首页卡片与导航。**文章正文用不透明 `--bg-solid` 承载，不叠模糊层**——这是长文可读性的硬边界。

工具页在 `sandbox` iframe 里是 opaque origin，读不到主站 CSS；因此切换主题时主站会把 `--bg / --ink / --violet / …` 的**实际计算值**随 `blog:theme` 一起下发，工具侧 `tool-bridge.js` 直接套用，不写死颜色。

---

## 挂一个新工具

四种 `mode`：

| mode | 产物位置 | 卡片点击后 | 适用 |
|---|---|---|---|
| `link` | 外部站点 | 直接跳转 | 已独立部署的工具 |
| `embed` | `public/tools/<id>/index.html` | iframe 运行时 | 独立静态产物，走 bridge |
| `native` | 组件 | 站内 | 轻量工具，复用主站主题 |
| `page` | `src/pages/tools/<id>.astro` | 站内详情页 | 要继承导航、主题与 SEO 的介绍页 |

步骤：

1. 按上表准备产物（`page` 模式就是新建一个 `.astro` 页面）。
2. 往 `src/data/tools.json` 的 `tools` 数组追加一条：
   `id / title / desc / icon / tags / mode / entry / status / version / updated / order`。
3. 跑 `npm run build`。`sync-tools.mjs` 会校验字段、检查 `embed` 产物或 `page` 页面是否存在、生成 `tools.index.json`；首页卡片、导航计数、工具索引页自动更新。所有模式的卡片都直接跳 `entry`。

事件：`tool:ready`（工具→主站，上报高度）、`blog:theme`（主站→工具，下发主题与色值）、`tool:resize`（工具→主站）。iframe 一律 `sandbox="allow-scripts allow-forms"`，不给 `allow-same-origin`，不共享 localStorage 与登录态。

**当前挂载 1 个工具**：KeyEcho 键鸣（`page` 模式，站内详情页），内容依据《KeyEcho 产品介绍说明》整理。接口自检台已移到 `dev-assets/bridge-demo/`，只在本地验证 iframe 挂载与换肤时用，不随站点发布。

---

## 文章互动：点赞与评论

所有文章统一由 `src/pages/pages/[code].astro` 渲染，互动区位于正文与前后篇导航下方，新增文章会自动带上，不用逐篇加。

**方案**：[Giscus](https://giscus.app) + 本仓库的 GitHub Discussions。点赞 = 评论区顶部的 👍 reaction，评论 = Discussions 回复。数据存到 `ZHANGChang47/BlogVuePress` 仓库里，没有独立数据库、没有行为追踪；代价是访客需要 GitHub 账号，国内访问 GitHub 可能不稳。互动区里有一行对访客可见的说明，写明「评论显示 GitHub 账号、内容公开保存」这两件事。

**为什么不自己做计数**：本站是纯静态产物，点赞数需要地方存。用 `localStorage` 只能记住访客自己那一下，别人看不见、换设备就没了，不是真实点赞，所以没做假按钮。打赏本轮不做——收款码通常带实名信息，与隐私要求冲突。

**配置**集中在 `src/config.ts`：

| 字段 | 值 |
|---|---|
| `repo` / `repoId` | `ZHANGChang47/BlogVuePress` / `R_kgDOI3n7Yw` |
| `category` / `categoryId` | `Announcements` / `DIC_kwDOI3n7Y84DLH62` |
| `enabled` | 目前 `true`（App 已授权） |

评论区按 `pathname` 映射到各篇笔记；`[code].astro` 里的脚本用 `postMessage` 把深浅色主题同步给 Giscus iframe。若访客加载不出 giscus.app，仍可从仓库 Discussions 直接参与。

**两个不能改的接线细节**（改错会静默劣化，页面不报错）：

- 容器必须带 `class="giscus"`（`id="giscusHost"` 另有用途）。giscus 的 `client.js` 只按 `.giscus` 找容器；找不到就自己新建一个 div 插到 `<script>` 后面，评论区会跑到互动卡片**外面**。
- 不要加 `data-loading="lazy"`。文章很长（互动区常在文档 9000px 以下），懒加载的 iframe 在长页面里可能一直不触发 `load`，`client.js` 就不会去掉 `opacity:0` 与 loading 骨架，访客只看到一块空白。用默认加载。

**如需临时降级**：把 `enabled` 改成 `false`，互动区会变成「前往讨论区」按钮，不暴露任何授权错误。恢复的前提仍是仓库所有者已在 <https://github.com/apps/giscus> 安装并授权 giscus App（OAuth 网页操作，token 无法代做）。改完跑 `npm run build`，再按「发布上线」发到 `gh-pages`。

---

## 数据迁移与验收

`npm run migrate` 会打印并用 `scripts/migration-report.json` 记录：

- **76 篇、短码唯一**，与 `../urls.txt` 的 76 条线上地址逐条比对：**缺失 0、多出 0**。
- 正文一字未改，只去掉 frontmatter 后重复的一级标题；代码围栏语言标识做了规范化（`JAVA→java`、`jsp→html`、`mysql→sql` 等），不改代码本体。
- **日期保留原值**。原站 75 篇 `date` 集中在 2023-02-03/04（另 1 篇 2019-12-25），是导入/归档标记而非写作时间；归档页明确标注，没有回填或编造任何一篇的日期。
- **标签按可复核的关键词规则生成**（标题 + 分区 + 正文前 4000 字，先剔除代码块、行内代码、链接目标与裸 URL），最多 4 个/篇；66 篇命中，其余如实标为「未标注」。标签页写明了来源，不是作者原标注。
- `categories` 统一为一级目录名，消除了原站混入的「技术 / 技术文档 / 云E办 / null」碎片。
- **2 处原站就已失效的本地图片引用**（`03.jQuery.md` 的 `Java_Web_Photo/...`、`06.Vue2项目笔记.md` 的 `C:\Users\DELL\...` Typora 路径）。相对路径会让 Astro 当模块解析并导致构建失败，因此替换成一行**显式缺失说明**（`> 原图缺失：…`），既不编造替代图，也不在页面上留下必然 404 的链接；说明行不会进入 meta description 与 RSS 摘要。另 1 个真实存在的图片已复制到 `public/media/`，全站站内引用经实测零 404。

---

## 已知边界

- 无后端、无登录、无 CMS、无外部搜索服务；工具通过静态产物挂载。
- 百度统计与 service worker 只在 `import.meta.env.PROD` 下启用，本地 `dev`/`preview` 不加载。
- 本机 Node 为 v22.22.2，而 `@astrojs/markdown-remark` 声明 `>=22.23.4`，安装时会有 EBADENGINE 警告；构建与运行均已验证正常。
- 全文索引约 2.1MB（未 gzip），首次打开搜索时加载一次并缓存在内存。
- 文章页「上一篇/下一篇」按迁移时保留的原始目录顺序（`sortKey`）组织，不是按日期。

---

## 部署

产物是 `next/dist/`，部署到 GitHub Pages 项目页根（`https://zhangchang47.github.io/BlogVuePress/`）。仓库根 `utils/deploy_api.py` 走 **GitHub Git Data API** 把产物推到 `gh-pages` 分支；本机代理有时掐断 `github.com` 的 git smart-HTTP 推送，推代码时先试普通 `git push`，失败再改用 API。

**`DIST` 已于 2026-11-14 切到 `next/dist`**，旧站产物 `docs/.vuepress/dist` 不再是发布源。注意 Pages 发布源是 `gh-pages` 分支，与代码分支相互独立，**推代码不会更新线上页面**，必须单独执行部署脚本。完整流程见「日常更新内容 → 发布上线」。
