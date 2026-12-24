import { options } from './esbuild-cases.js'

// A condensed option reference shown below each knowledge article. Keys are the
// paths a task lists in its fields, plus the filename placeholders its config uses.
const families = { esbuild: 'esbuild', Rollup: 'rollup', Rolldown: 'rollup', webpack: 'webpack', Rspack: 'webpack' }

const lowering =
  '产物要兼容的语法版本，如 `es2019`，默认 `esnext`（不降级）。高于目标的新语法会被改写成等价的旧写法。它只转换语法，不补充缺失的 API。'
const rawSource =
  '产物内容的包装类。打包器里的每份产物都是一个 Source 对象，`new RawSource(文本)` 把一段字符串包装成可以输出的产物。'

const notes = {
  esbuild: {
    bundle:
      '是否打包。`false`（默认）只转换入口这一个文件，`import` 语句原样留在产物里。`true` 会沿着 `import` 把依赖合并进来，遇到 CSS 就另外输出一份样式表。',
    entryNames:
      '入口产物的文件名模板，可以用 `/` 放进子目录。不用写扩展名，esbuild 按产物类型补上 `.js` 或 `.css`，所以脚本和样式共用这一条规则。可用占位符有 `[dir]`、`[name]`、`[hash]`、`[ext]`，默认 `[dir]/[name]`。',
    minify:
      '是否压缩产物，包括删除空白和注释、缩短局部变量名、改写成更短的等价写法。对 JS 和 CSS 都生效，默认 `false`。',
    outfile: '直接写出产物的完整路径，只适用于单个入口。入口导入的 CSS 会输出为同名的 `.css` 文件。',
    treeShaking: '是否删除没有被用到的代码。开启打包时默认就是 `true`，显式写 `false` 会把所有声明都留下。',
    drop: '构建时直接删除指定的语句，可填 `console`（所有 `console.*` 调用）和 `debugger`。它不判断这些语句是否有用，写在参数里的表达式也会一起消失。',
    jsx: 'JSX 的处理方式。`transform`（默认）生成 `React.createElement` 调用，`automatic` 自动从 `react/jsx-runtime` 导入所需函数，`preserve` 原样保留 JSX。',
    target: lowering,
    sourcemap:
      '是否生成 Source Map，默认不生成。`true` 输出独立的 `.map` 文件，并在脚本末尾用 `sourceMappingURL` 注释指向它。`inline` 把映射内嵌进脚本，`external` 只生成文件、不加注释。',
    platform:
      '代码将在哪里运行，可填 `browser`（默认）、`node` 或 `neutral`。它会改变一批默认行为，例如输出格式、是否替换 `process.env.NODE_ENV`、Node.js 内置模块是否自动外置。',
    format:
      '产物的模块格式，可填 `iife`、`cjs` 或 `esm`。不写时由 `platform` 决定，打包到 `browser` 默认 `iife`，打包到 `node` 默认 `cjs`。',
    external: '不打进产物的模块名列表，支持 `*` 通配。命中的 `import` 或 `require` 原样保留，等到运行时再加载。',
    packages:
      '统一处理包依赖。设为 `external` 后，所有看起来像包名的导入（不以 `.` 或 `/` 开头）都保持外置，不用逐个写进 `external`。默认 `bundle`。',
    '[name]': '入口文件名去掉扩展名。练习的入口是 `src/index.js`，所以得到 `index`。',
    '[hash]': '根据这份产物的内容算出的一段字符串。内容不变它就不变，内容变了它就变，文件地址也随之更新。',
  },
  // Shared by Rollup and Rolldown.
  rollup: {
    output:
      '输出选项。配置分成两半。顶层字段决定怎么读取和分析源码，如 `input`、`external`、`treeshake`。`output` 决定怎么把结果写成文件，如模块格式、文件名、分包。同一次分析可以写出多份产物，这时 `output` 写成数组。',
    'output.entryFileNames':
      '入口产物的文件名模板。入口产物指从 `input` 出发直接生成的那个文件。模板要自己写扩展名，可以用 `/` 放进子目录。占位符有 `[name]`、`[hash]`、`[format]`，默认 `[name].js`。',
    'output.chunkFileNames':
      '分包的文件名模板。分包指入口以外的 JS 产物，来自代码分割或手动分组。占位符与 `entryFileNames` 相同，其中 `[name]` 取分包的名字。默认 `[name]-[hash].js`。',
    'output.assetFileNames':
      '资源的文件名模板。资源指 JS 以外、由插件输出的文件，这里是 CSS。占位符有 `[name]`、`[hash]`、`[extname]`、`[ext]`，默认 `assets/[name]-[hash][extname]`。',
    'output.format':
      '产物的模块格式。`es`（也可写 `esm`、`module`）保留 `import` 和 `export`，`cjs`（也可写 `commonjs`）改写成 `require` 和 `exports`。默认 `es`。',
    'output.sourcemap':
      '是否生成 Source Map，默认 `false`。`true` 输出独立的 `.map` 文件，并在脚本末尾用 `sourceMappingURL` 注释指向它。`inline` 把映射内嵌进脚本，`hidden` 只生成文件、不加注释。',
    external:
      '不打进产物的模块列表，可以写包名。命中的导入保留在产物里，按 `output.format` 写成 `import` 或 `require`，运行时由使用方提供。',
    treeshake: '是否删除没有被用到的代码，默认 `true`。写成对象可以调整判断依据，写 `false` 则保留全部代码。',
    'treeshake.manualPureFunctions':
      '手动声明的纯函数名单。纯函数指调用它不会产生任何副作用，只要返回值没人用，整次调用就可以删掉。打包器不会验证这份声明。',
    '[name]':
      '当前产物的名字。入口取入口名，练习的入口是 `src/index.js`，得到 `index`。分包取分包名，资源取原文件名。',
    '[hash]':
      '根据这份产物的最终内容算出的一段字符串，可以用 `[hash:8]` 指定长度。内容不变它就不变，内容变了它就变。分包换名后，入口里的导入路径跟着改，入口的哈希也会更新。',
    '[extname]': '带点的扩展名，如 `.css`。只能用在 `assetFileNames` 里。',
  },
  Rollup: {
    'output.manualChunks':
      '手动分包。键是分包名，会填进 `chunkFileNames` 的 `[name]`。值是要放进这个分包的模块列表，可以直接写包名。列出的模块和只被它们用到的依赖会合成一个文件。',
  },
  Rolldown: {
    'output.minify':
      '是否压缩产物。`true` 完整压缩，缩短变量名并删除空白。`false` 不做任何处理。默认 `dce-only`，只删除不会执行的代码。',
    'output.codeSplitting':
      '控制代码分割。`true`（默认）自动分割，动态导入和多个入口共用的模块会成为独立文件。`false` 把动态导入合并回去。写成对象可以追加手动分组。Rollup 的 `manualChunks` 在 Rolldown 中已弃用，由它接替。',
    'output.codeSplitting.groups':
      '手动分组规则的数组，每条规则把匹配到的模块放进一个分包。`name` 是分包名，会填进 `chunkFileNames` 的 `[name]`。`test` 决定收哪些模块，写字符串表示模块路径里包含这段文字。官方还提供 `priority`、`minSize` 等条件，本题只开放 `name` 和 `test`。',
    transform:
      '内置转换器 Oxc 的选项。它在打包前把 TypeScript、JSX 和新语法改写成普通 JavaScript，属于读取源码的环节，所以写在顶层。',
    'transform.jsx':
      'JSX 的处理方式。`react` 生成 `React.createElement` 调用，`react-jsx` 自动从 `react/jsx-runtime` 导入所需函数，`preserve` 原样保留 JSX。',
    'transform.target': lowering,
  },
  // Shared by webpack and Rspack, including the script exercises.
  webpack: {
    output: '输出选项，决定产物写到哪里、叫什么名字。',
    'output.filename':
      '随页面一起加载的脚本的文件名模板，包括入口和拆出的运行时。模板要自己写扩展名，可以用 `/` 放进子目录。占位符有 `[name]`、`[id]`，以及 `[contenthash]`、`[chunkhash]`、`[fullhash]` 三种哈希。默认 `[name].js`。',
    'output.cssFilename':
      '样式表的文件名模板，写法和占位符与 `output.filename` 相同，扩展名用 `.css`。需要启用内置的 CSS 支持才生效，练习已启用。',
    optimization: '优化相关的开关，如压缩、拆分运行时、替换环境常量。多数选项的默认值跟随 `mode`。',
    'optimization.minimize':
      '是否压缩产物。`mode` 为 `production` 时默认 `true`，为 `development` 时默认 `false`。',
    'optimization.runtimeChunk':
      '是否把运行时代码拆成独立文件。`false`（默认）留在入口里。`single` 让所有入口共用一个名为 `runtime` 的文件。`true` 或 `multiple` 给每个入口各拆一个。写成 `{ name }` 可以自己起名。',
    'optimization.nodeEnv':
      '在编译时把源码里的 `process.env.NODE_ENV` 替换成指定的字符串。默认取 `mode` 的值，写 `false` 则不替换。',
    devtool:
      '是否生成 Source Map，以及生成哪一种。值由几个词拼成。`source-map` 输出独立的 `.map` 文件，`inline-` 把映射内嵌进脚本，`hidden-` 不在脚本里加引用注释，`nosources-` 不带源码内容，`cheap-` 只记录行号，`module-` 连同 loader 提供的映射一起处理。写 `false` 则不生成。',
    resolve: '模块解析规则，决定一条 `import` 或 `require` 请求最终落到哪个文件。',
    'resolve.alias':
      '导入路径的别名表。键是源码里写的请求名，值是替换成的路径。默认按前缀匹配，`lodash` 也会命中 `lodash/chunk`。键名末尾加 `$` 表示只匹配完全相同的请求。',
    name: '容器名称。远程入口执行后会用这个名字注册容器，主应用按它查找。同一个页面里要保持唯一。',
    filename: '容器入口的文件名，写相对输出目录的路径。主应用先下载这个文件，才能拿到容器。',
    exposes:
      '对外公开的模块表。键是公开名，以 `./` 开头，主应用按它请求模块。值是项目里对应的模块路径。公开的模块会打成独立的分包，用到时再加载。',
    '[name]': '当前产物的名字。入口取 `entry` 里的键，练习预设为 `index`。拆出的运行时默认叫 `runtime`。',
    '[contenthash]':
      '只根据这一份产物的内容计算，JS 和 CSS 各算各的。内容不变，文件名就不变。后面加 `:8` 表示截取前 8 位。',
    '[fullhash]': '整次构建的哈希。任何一个文件有变化，所有用它命名的文件都会换名。后面加 `:8` 表示截取前 8 位。',
    'constructor(options)':
      '插件类的构造函数。配置里写 `new Plugin(options)` 时，传入的对象原样到达这里，通常存到 `this` 上供后面使用。',
    'apply(compiler)':
      '插件的入口方法。打包器启动时调用一次，传入代表整次构建的 `compiler`。插件在这里往各个钩子上注册回调。',
    'thisCompilation.tap':
      '写法是 `compiler.hooks.thisCompilation.tap(插件名, 回调)`。每开始一次编译触发一次，回调收到 `compilation`，里面保存这次编译的模块和产物。',
    'processAssets.tap':
      '写法是 `compilation.hooks.processAssets.tap(插件名, 回调)`。产物生成之后、写出之前触发，回调收到按文件名索引的 `assets` 对象。',
    'compiler.webpack.sources.RawSource': rawSource,
    'compiler.rspack.sources.RawSource': rawSource,
    'compilation.emitAsset':
      '写法是 `compilation.emitAsset(文件名, source)`。向本次编译新增一份产物，它会和其他产物一起输出。',
    'collect(code, keys)':
      '模板预留的方法，本题只需补全它。`code` 是一份脚本产物的文本，`keys` 是所有脚本共用的 `Set`。',
    'acorn.parse':
      '写法是 `acorn.parse(代码, { ecmaVersion })`。把 JavaScript 文本解析成 AST，也就是用嵌套对象表示的语法树。',
    'walk.simple':
      '写法是 `walk.simple(ast, { 节点类型(node) {} })`。遍历整棵语法树，每遇到一个对应类型的节点，就调用同名的处理函数。',
    CallExpression:
      '函数调用对应的节点类型。`callee` 是被调用的对象，`arguments` 是实参节点组成的数组。',
    'keys.add': '`Set` 的添加方法。重复添加同一个键只会保留一份，模板会在最后统一排序和输出。',
    'chain.output.filename':
      '链式写法的 `output.filename`。调用 `chain.output.filename(模板)` 就是设置脚本的文件名模板。',
    "chain.plugin('i18n').tap":
      '按 ID 找到已注册的插件，修改它的构造参数。回调收到原来的参数数组，返回值会整个替换它。',
    isProd: '回调第二个参数里的布尔值，生产构建时为 `true`。',
  },
}

export const fieldsOf = (task) =>
  task.fields ||
  options[task.id] || ['output.format', 'output.entryFileNames', 'output.chunkFileNames', 'output.manualChunks']

// Parent paths come first, so `output` is introduced before `output.entryFileNames`.
export function fieldNotes(task) {
  const keys = new Set()
  for (const field of fieldsOf(task)) {
    const parts = field.replace('[]', '').split('.')
    parts.forEach((_, i) => keys.add(parts.slice(0, i + 1).join('.')))
  }
  for (const [name] of (task.starter + task.solution).matchAll(/\[\w+(?=[:\]])/g)) keys.add(name + ']')
  const shared = notes[families[task.engine]]
  return [...keys].map((key) => [key, notes[task.engine]?.[key] ?? shared[key]]).filter(([, text]) => text)
}
