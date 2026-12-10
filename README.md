# fluently · 雅思听说工作台

参照 `https://wangnanxin0215.github.io/Ielts-SPK-app/` 的**功能布局**重做的一版可运行代码：
顶部栏 + 欢迎区 + 左列（词汇卡 / 发音跟读卡）+ 右列（情景对话 / 本周学习 / 复习提示），配色与文案风格保持一致。

**零构建、零外部依赖、零框架**。所有功能用浏览器原生能力实现，直接把文件放进仓库根目录就能跑。

---

## 一、部署到 GitHub Pages（推荐）

1. 把本目录下**全部文件**上传到仓库 `Ielts-SPK-app` 的**根目录**（`main` 分支）。
   - 新的 `index.html` 会**覆盖**旧的那份开发壳页面 —— 这一步是关键，旧文件引用了不存在的 `main.js` 并带 `EventSource('/esbuild')`，是白屏的根源。
   - 旧目录 `dist/`、`docs/`、`src/`、`scripts/`、`package.json` 等可以保留，但**不要**再把 Pages 源指向 `docs/`；两份旧构建的 JS hash 不一致，容易混用。
2. 仓库 → **Settings → Pages** → Build and deployment：
   - Source：`Deploy from a branch`
   - Branch：`main` / 文件夹选 **`/ (root)`**
   - 保存。
3. 等 1–2 分钟，访问 `https://wangnanxin0215.github.io/Ielts-SPK-app/`。
4. `.nojekyll` 已随附，避免 GitHub Pages 的 Jekyll 处理跳过下划线开头的文件。
5. ⚠️ 先确认 Source 不是「GitHub Actions」：若旧仓库留有自动部署 workflow 且仍指向 `docs/`，请改回 `Deploy from a branch` / `main` / `/ (root)`，否则旧 workflow 会把过期产物重新推上线、覆盖掉新页面。

> 本地预览：直接双击 `index.html` 即可（录音功能在非 HTTPS 的 `file://` 下可能被浏览器禁用，属正常限制）；
> 或在本目录运行 `python -m http.server 8080` 后访问 `http://localhost:8080`。

---

## 二、文件清单

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面骨架，根目录入口（Pages 直接可用） |
| `styles.css` | 全部样式，含桌面两列 / 移动端单列 + 底部导航 |
| `data.js` | 12 个听力场景共 97 个词条 + 跟读句 + 对话引导模板 |
| `app.js` | 全部交互逻辑、状态持久化、语音与录音、云同步 |
| `config.js` | 云服务公共配置（仅 3 个可公开字段） |
| `manifest.webmanifest` / `icon.svg` / `sw.js` | PWA：可「添加到主屏幕」、断网可用 |
| `.nojekyll` | GitHub Pages 必需 |
| `.github/workflows/build-android.yml` | 可选：手动触发云构建 APK（不自动运行，不影响 Pages） |

---

## 三、这一版修掉了原版的哪些问题

| 原版问题 | 本版处理 |
| --- | --- |
| 根目录 `index.html` 是开发壳，引用不存在的 `main.js`，Pages 选 root 必白屏 | 根目录就是可直接运行的成品页，无构建步骤、无 dev server 残留 |
| `dist/` 与 `docs/` 两份 JS hash 不同的构建产物，版本混乱 | 单一源码入口，不再有构建产物 |
| 日期、`早上好 Lynn`、`2/5`、`7 天连学`、柱状图 `2.4 小时`、`8 个待复习词` 全部写死 | 日期/问候/目标进度/连续天数/本周时长/复习数量全部实时计算 |
| 「认识」点了不记录，对话与录音刷新即丢 | 全部状态存 `localStorage`，刷新后恢复 |
| `MediaRecorder` 硬编码 `audio/webm`，Safari 无法录音 | 自动探测 `webm / mp4 / ogg` 支持的 mimeType，回退浏览器默认 |
| TTS 未处理 voices 加载、Chrome 挂起、失败态卡住 | 等 `voiceschanged` 选英文音色、`resume()`、超时兜底、错误提示 |
| 语音识别错误提示粗糙、无权限说明 | 按 `not-allowed / no-speech / network / audio-capture` 分类提示，明确键盘输入降级 |
| 「AI 对话」实为本地模板但未说明 | UI 明确标注「本地引导练习」，不伪装成大模型 |
| 650KB 打包 + 一堆未使用依赖 | 全部手写，总体积约 60KB，首屏无网络请求 |
| 切换单词自动清空对话、移动端无导航 | 切换单词保留对话历史；移动端底部固定 Tab 导航 |
| 首屏单词 `sustainable` 的例句与固定跟读句第一句完全相同，连续出现两句重复 | 跟读句列表按文本去重，任何单词都不会出现重复句 |

---

## 四、功能与数据

- **词汇卡**：12 个听力场景标签、词形/音标/词性/释义/中英例句、显示/隐藏翻译、单词与例句朗读、0.75×–1.0× 语速、连续播放本场景全部例句（当听力泛听用）、「认识」计入掌握与复习队列。
- **情景对话**：围绕当前单词的多轮引导追问，支持键盘输入与浏览器语音听写，可朗读示范句、重置对话。
- **发音跟读**：动态取当前单词例句 + 固定重点句（自动去重），含重音/连读提示；标准发音、录音（带计时）、本地回放、上下句切换，到末句自动禁用「下一句」。
- **进度**：今日目标、连续学习天数、最近 7 天真实学习时长柱状图、间隔复习提醒。
- **PWA**：HTTPS 下可「添加到主屏幕」，断网后核心功能仍可用。

学习记录默认保存在浏览器本机（`fluently.state.v1`），不会上传任何内容。

---

## 五、关于云端账号同步（重要）

`config.js` 里的三个值来自 WorkBuddy 云服务开通时返回的 `publicConfig`，只有它们可以放在前端。
服务端会**校验精确的 Origin**，所以：

- 部署在**应用保留域名**（`config.js` 的 `endpoint` 对应域名）下 → 自动启用邮箱验证码登录，练习记录写入云端 `practice_records`，学习目标写入 `study_profile`，两张表均已开启 RLS 行级隔离，用户只能读写自己的数据。
- 部署在 **GitHub Pages / 本地打开** → 自动进入「本地模式」，顶部显示状态徽章，所有练习功能照常可用，记录只存本机。**这不是故障**，也不影响使用；此时应用不会发起任何外部请求。

云端 SDK 采用**按需加载**（只有域名匹配时才动态引入），因此 GitHub Pages 上的页面完全零外部依赖。
如果需要 GitHub Pages 也具备跨设备同步，需要换成自有后端（如 Supabase）并为该域名配置允许来源 —— 这属于另一套改造，当前代码未包含。

---

## 六、如果之后想要真正的 APK

这套代码是标准静态站点，可直接用 Capacitor 包成 Android 原生工程：

```bash
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init fluently com.example.fluently --web-dir=.
npx cap add android
npx cap open android
```

本机（Windows）没有 Java / Android SDK / Gradle，无法在这里编译出 APK；iOS 必须 macOS + Xcode。
因此工程里已附一个**可选**的 GitHub Actions workflow 做云构建，见下节。

---

## 七、可选：用 GitHub Actions 云构建 APK

`.github/workflows/build-android.yml` 已随附，默认**不会自动运行**（只在手动触发时执行），因此不会干扰 Pages 部署，也不会在每次 push 后产生失败的检查项。

1. 把本目录全部文件（含 `.github/`）push 到仓库。
2. 仓库 → **Actions** → 左侧选 **Build Android APK (optional)** → **Run workflow** → 选 `main` → 运行。
3. 约 5–10 分钟后，在该次运行的 **Artifacts** 区下载 `fluently-debug-apk`（内含 `app-debug.apk`），传到 Android 手机即可安装。

原理：workflow 在 runner 的临时目录 `.capbuild/` 里用 Capacitor 6 新建 Android 工程，把根目录的静态文件复制进 `www/`，由 `ubuntu-latest`（自带 JDK 17 与 Android SDK）执行 `gradlew assembleDebug`。`android/`、`node_modules/`、`package.json` 只存在于 CI 工作区，**不会污染仓库**。

> 注意：这是 **debug 签名**安装包，仅供自测。正式上架需要生成签名密钥、改用 `assembleRelease` 并配置签名。
> Android WebView 里 `speechSynthesis`（朗读）与语音听写能力取决于系统 WebView 版本，可能不可用；键盘输入、词汇、进度、本地存储等核心功能不受影响。云端登录在 WebView 的 `http://localhost` origin 下会自动降级为本地模式，属预期行为。
