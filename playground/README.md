# Bundler Gym Playground

选一道题，阅读目标，修改配置，再用真实的打包产物检查答案。首次打开默认展示 01 缓存题。通过左上角的题库可从 00 开始。

## 直接体验

[打开在线练习](https://coderserio.github.io/bundler-gym/)。也可以用近期版本的 Chrome 打开离线版 `Bundler-Gym.html`。离线版只在查看外部文档和原仓库时需要联网。首次构建包含 WebAssembly 初始化时间，页面显示的耗时只供观察。

- 每题的「相关知识」提供简短说明，底部可以查阅官方文档和对应关卡的学习笔记。
- 「项目文件」按目录展示源码和当前轮次的构建产物。入口默认为 `src/index.js`，输出目录固定为 `output/`，两者都不用手填。命名模板支持子目录，例如 `assets/[name]-[hash]`。
- 点文件查看带行号的只读代码，点文件夹展开或折叠。也可以用上下方向键选择、左右方向键展开或折叠，按回车打开文件。
- 点击「运行」或按 ⌘ / Ctrl + Enter 预览检查结果。在「构建产物」切换轮次时，项目树中的 `output/` 也会同步更新。修改配置后需要重新构建才会显示产物。
- 「提交判题」会重新运行检查，通过后记录进度。全部操作在本机完成。浏览器按自己的存储规则保存草稿和进度，移动文件或更换浏览器可能看不到原存档。
- 编辑器只接受 JSON5 配置对象，可用单引号、注释和尾逗号。每题可用字段见右上角的使用说明。无需写 export default，不支持任意 JS、插件、外部 npm 安装或网络导入。页面不会执行生成的业务脚本。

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

| 题目 | 浏览器引擎 | 判定依据 |
| --- | --- | --- |
| 00 打包页面 | esbuild | 入口、CSS 来源、文件名及合计体积 |
| 01 内容哈希 | esbuild | 原样重建后文件名稳定，仅改欢迎语后脚本文件名更新、样式文件名不变 |
| 02 Tree shaking | esbuild | 在不混淆变量名的范围内，检查加法、未用声明、初始化日志和样式 |
| 03 拆分第三方依赖 | Rollup | 检查分包里的模块及入口导入，分别修改业务文案和依赖源码并对比文件名 |

前三题直接读取旧项目 00 至 02 的源码，把练习改写为 esbuild 配置题。03 用模拟 ESM 包 tiny-format 表达原题的拆包与缓存问题，未引入 React 和 lodash。题面图中的哈希仅为示意，实际以「构建产物」为准。

## 继续开发

- `fixtures.mjs` 从现有案例收集只读文件。`src/esbuild-cases.js` 和 `src/rollup-case.js` 定义题目、配置范围、构建变体和验收逻辑。
- `src/knowledge.js` 存放知识摘要与出处。`src/worker.js` 运行打包器，`src/app.js` 管理题库、配置和结果展示。编辑或切换题目会中断进行中的任务，最长运行时间为 60 秒。
- `npm test` 使用原生 esbuild 和浏览器版 Rollup 检查配置与产物。升级打包器后请再打开生成的 HTML 实测，尤其留意 Rollup 的 WASM 资源定位、esbuild 的输出格式和体积预算。
- 这是本地自测工具。题解、判定逻辑和存档都在客户端，不适合作为可信比赛排名或考试评分依据。
