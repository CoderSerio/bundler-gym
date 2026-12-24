# Bundler Gym Playground

题库有 15 道题，在线版共 34 种练习组合。选一道题，阅读目标，修改配置，再用真实的打包产物检查答案。首次打开默认展示 01 缓存题。通过左上角的题库可从 00 开始。

## 直接体验

[打开在线练习](https://coderserio.github.io/bundler-gym/)。也可以用近期版本的 Chrome 打开离线版 `Bundler-Gym.html`。离线版只在查看外部文档和原仓库时需要联网。首次使用某个打包器需要加载引擎。页面显示从调用构建接口到完成检查的耗时，可能包含引擎内部的初始化时间。

- 拖动分隔条调整题目区宽度和编辑器高度，拖动交点可以同时调整两个方向。用方向键微调，双击分隔条或按回车可复位。窄屏下三个面板各自调高。浏览器会记住布局。
- 点击编辑器左上角的打包器名称可以切换。每道题的模板、草稿和通过记录按打包器分开保存。任选其一通过即可完成本题，重复通关不会重复计分。题库中的[官方图标](src/logos/README.md)标明当前环境可用的打包器。
- 鼠标悬停、键盘聚焦或轻触灰色选项，可以查看当前题目或运行环境的限制。上下方向键选择，回车确认，Esc 关闭。
- 「相关知识」、提示、题解和可用字段会跟随打包器切换。知识摘要下方的字段速查逐项说明本题用到的选项和占位符，再往下可以查阅官方文档和对应关卡的学习笔记。
- 左侧「项目文件」只展示输入，右下「构建产物」只展示输出。入口默认为 `src/index.js`，输出目录固定为 `output/`，两者都不用手填。命名模板支持子目录，例如 `assets/[name]-[hash]`。
- 点文件查看带行号的只读代码，点文件夹展开或折叠。也可以用上下方向键选择、左右方向键展开或折叠，按回车打开文件。
- 点击「运行」或按 ⌘ / Ctrl + Enter 预览检查结果。在「构建产物」切换轮次时，左侧正在查看的源码保持不动。修改配置后需要重新构建才会显示产物。
- 「提交判题」会重新运行检查，通过后记录进度。全部操作在本机完成。浏览器按自己的存储规则保存草稿和进度，移动文件或更换浏览器可能看不到原存档。
- 00 到 11 题填写 JSON5 配置对象，可以写单引号、注释和尾逗号。12 到 14 题编写 JavaScript，用 `export default` 导出插件类或配置函数。右上角的使用说明会列出当前题目的常用接口。页面不会执行生成的业务脚本。

## 题目与打包器

| 题目 | 在线版可选打包器 | 验收目标 |
| --- | --- | --- |
| 00 打包页面 | esbuild、Rolldown、Rspack | 给脚本和样式表命名，合计不超过 560 B |
| 01 内容哈希 | esbuild、Rollup、Rolldown、Rspack、webpack | 原样重建后文件名稳定，仅改欢迎语后脚本文件名更新、样式文件名不变 |
| 02 Tree shaking | esbuild、Rollup、Rolldown | 保留加法、初始化日志和样式，移除未用函数 |
| 03 拆分第三方依赖 | Rollup、Rolldown | 检查分包中的模块及入口导入，分别修改业务文案和依赖源码并对比文件名 |
| 04 运行时缓存 | webpack、Rspack | 把运行时拆到独立文件，改动业务后只更新业务包 |
| 05 迁移与调试 | webpack、Rspack | 保持样式表路径，同时输出保留源码的行级 Source Map |
| 06 双格式组件库 | Rollup、Rolldown | 发布 ESM 和 CommonJS 两份入口，并将共享依赖排除在外 |
| 07 编译 TSX | esbuild、Rolldown | 使用自动 JSX 运行时、转换新语法并输出独立源码映射 |
| 08 SSR 入口 | esbuild | 面向 Node.js 构建，检查模块格式和外部依赖 |
| 09 模块联邦 | webpack、Rspack | 配置发布端的远程入口、容器名称和公开组件 |
| 10 依赖治理 | webpack、Rspack | 通过模块别名断开循环并替换未声明的依赖 |
| 11 文案清单 | webpack、Rspack | 通过编译期常量排除调试分支，核对正式脚本和插件生成的清单 |
| [12 手写插件](https://coderserio.github.io/bundler-gym/#12) | webpack、Rspack | 通过构造参数接收清单名，按本次构建的脚本和样式表生成文件列表 |
| [13 解析 AST](https://coderserio.github.io/bundler-gym/#13) | webpack、Rspack | 用 Acorn 遍历调用表达式，从多个分包提取翻译键，去重并排序 |
| [14 修改已有插件](https://coderserio.github.io/bundler-gym/#14) | webpack、Rspack | 用 rspack-chain 区分开发与生产环境，调整文件名并保留插件前缀选项 |

在线版按需加载打包器。[Rolldown](https://www.npmjs.com/package/@rolldown/browser) 和 [Rspack](https://rspack.rs/api/javascript-api/browser) 使用多线程 WASM，需要跨源隔离。GitHub Pages 首次选择这两者之一时，页面会注册限定在本站路径下的 Service Worker 并自动刷新一次。它只为站内页面和 Worker 脚本补充响应头，不缓存代码。若浏览器限制了 Service Worker，请在独立标签页打开在线版或使用本地开发服务器。

直接打开离线 HTML 可用 esbuild、Rollup 和 webpack，共 18 种组合，覆盖全部 15 道题。浏览器无法在这个文件中开启多线程，因此 Rolldown 和 Rspack 会显示为不可选。

## 手写插件

- 第 12 题从 `constructor(options)` 和 `apply(compiler)` 开始，支持 `thisCompilation` 和 `processAssets` 的同步 `tap`。练习会把钩子绑定到真实编译过程，将当前产物的名称和文本复制到插件运行环境。可以通过 `compilation.getAssets()` 或回调的 `assets` 读取它们，用 `RawSource` 和 `emitAsset` 新增一份 JSON 清单。
- 第 13 题沿用上述接口，编辑器中可直接使用 `acorn.parse` 和 `walk.simple`。第二轮更换标题并异步加载支付模块。打开「构建产物」即可核对异步分包及清单。
- 第 14 题使用真实的 [rspack-chain](https://github.com/rstackjs/rspack-chain)，提供 [Rsbuild 的 bundlerChain 回调](https://rsbuild.rs/config/tools/bundler-chain)中的同步配置和 `isProd`。题目已注册文案插件，只将校验后的脚本名、清单名和筛选前缀用于实际打包，不启动完整的 Rsbuild 项目。
- 每轮构建在独立的 [QuickJS](https://github.com/justjake/quickjs-emscripten) 上下文中执行提交的代码。通过 `console.log` 可以在判题结果中查看参数。每次同步回调限时约一秒，每个上下文限制 16 MiB 内存，不支持访问浏览器、网络、外部模块或任意编译器接口。题目的辅助代码和 QuickJS 在进入这类题目后按需加载。

## 从源码构建

推荐用 Node.js 22 LTS 的最新补丁版和 npm。`playground/` 单独安装依赖和项目级 Vite+，不需要修改原有 pnpm 工作区。构建会读取相邻 `cases/` 目录下 00 到 02 的示例源码。

从包含 `cases` 和 `playground` 的目录开始执行。

```sh
cd playground
npm ci --ignore-scripts
npm run dev
```

开发时运行 `vp dev`，访问终端给出的 `/bundler-gym/` 地址。也可以通过 npm 脚本调用项目内的 vp 命令。下列命令在 `playground/` 目录执行。

```sh
npm test
npm run build
npm run preview
```

`npm run build` 执行 `vp build`，输出到 `dist/`。`npm run preview` 在本地预览构建结果。需要单个 HTML 时运行 `npm run build:offline`，再取出 `dist/offline/Bundler-Gym.html`。默认的网页构建会清空 `dist/`，请先将要保留的离线版复制到其他目录。

## GitHub Pages

工作流 `.github/workflows/playground-pages.yml` 在 `main` 或 `feat/browser-playground` 上相关文件变更时执行测试和网页构建，将静态产物发布到 GitHub Pages。仓库使用 GitHub Actions 作为发布来源。新部署到其他仓库时，要同步修改 `vite.config.js` 中的 `base` 和原文链接。

## 练习边界

- 00 至 02 从旧项目读取源码。Rollup 的 02 使用等效 ES 模块替代原 CommonJS 示例，保留初始化日志。Rollup、Rolldown 的练习用内置插件把 CSS 作为独立资源输出。03 用模拟 ESM 包 tiny-format 表达拆包与缓存问题。
- 04 至 11 用精简的内存项目练习原关卡的核心配置。05 对比 webpack 与 Rspack 的样式路径和调试精度。06 练习双格式发布，不生成类型声明。07 可选 Rolldown 内置的 Oxc 或 esbuild。08 只检查服务端构建，09 只构建模块联邦发布端。10 使用本地替代模块，11 由预装插件收集固定字符串文案。
- `webpack-browser.mjs` 预打包 webpack，提供内存文件系统和所需的 Node.js 接口。题目只开放指定的配置字段或插件接口，不支持安装第三方 loader 或插件。
- 判题在浏览器的 Web Worker 内运行。切换打包器、切题或编辑配置会取消正在进行的任务，引擎加载最长等待 180 秒，调用构建接口后单独计时 60 秒。已加载的引擎在当前 Worker 内复用。输出目录是内存中的虚拟路径。题解、判定逻辑和存档都在客户端，不适合作为可信比赛排名或考试评分依据。

## 继续开发

- `fixtures.mjs` 收集只读输入。`src/catalog.js` 组合每道题的可选打包器，`src/languages.js` 管理菜单、不可用原因与草稿标识，`src/worker.js` 选择打包器。`src/judge.js` 中的缓存与摇树判定可跨打包器复用。
- 更新依赖后先执行 `npm test`，再用 Chrome 实测各打包器的初始配置和参考解。Rspack 的浏览器包和 WASM 运行时需要匹配的 `@emnapi/core` 与 `@emnapi/runtime` 版本，因此项目显式固定了这两个依赖。
