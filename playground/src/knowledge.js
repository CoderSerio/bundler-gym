export const knowledge = {
  '00': {
    title: '一个入口，为什么会生成两个文件？',
    intro: '入口决定从哪儿开始打包。最终会生成哪些文件，还要看入口依赖了什么。',
    sections: [
      {
        heading: '从入口找到依赖',
        text: '`src/index.js` 第一行导入了 `styles.css`。打包时，esbuild 会沿着 `import` 找到样式，单独生成 CSS 文件。',
      },
      {
        heading: '让 HTML 找到文件',
        text: 'HTML 用 `<script>` 加载脚本，用 `<link>` 加载样式。两条路径都要和输出目录、文件名对得上。',
      },
      {
        heading: '看懂体积预算',
        text: '代码压缩能去掉多余空白、缩短局部变量名。本题统计生成的 JS 和 CSS 共多少字节，不计网络传输时的压缩效果。',
      },
    ],
    sources: [
      { title: 'esbuild · 打包入口及其依赖', url: 'https://esbuild.github.io/api/#bundle' },
      {
        title: 'esbuild · 从 JavaScript 导入 CSS',
        url: 'https://esbuild.github.io/content-types/#css-from-js',
      },
      { title: 'esbuild · 代码压缩', url: 'https://esbuild.github.io/api/#minify' },
    ],
  },
  '01': {
    title: '换了文案，为什么还看到旧页面？',
    intro: '如果脚本一直叫 `index.js`，而浏览器缓存的副本仍在有效期内，用户再次访问时就可能读到旧文案。',
    sections: [
      {
        heading: '让文件名反映内容变化',
        text: '内容哈希是根据文件内容算出的一段短字符串。把它放进文件名，脚本一改，地址也跟着变。没改过的样式表仍可复用原来的缓存。',
      },
      {
        heading: '发布时也要更新引用',
        text: '浏览器不会猜出新文件名。上线时要让 HTML 引用新脚本，并让浏览器及时检查 HTML 是否有更新。',
      },
      {
        heading: '用三次构建验证',
        text: '先原样构建两次，再只改欢迎语。如果每次都用构建时间命名，连没变的 CSS 都会换地址，用户也得重新下载。',
      },
    ],
    sources: [
      {
        title: 'MDN · 用新 URL 更新缓存资源',
        url: 'https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/Caching#缓存破坏',
      },
      { title: 'esbuild · 入口文件名与内容哈希', url: 'https://esbuild.github.io/api/#entry-names' },
    ],
  },
  '02': {
    title: '哪些代码可以安全删掉？',
    intro: 'Tree shaking（摇树优化）会移除程序用不到的声明，同时保留会影响程序行为的代码。',
    sections: [
      {
        heading: '同一个模块也能只留一部分',
        text: '通过 ES 模块的 `import` 和 `export`，打包器能看出入口只用了 `math.js` 里的 `add`，可以移除 `sub`。',
      },
      {
        heading: '留意模块的副作用',
        text: '旧模块加载时会打印日志，样式表会改变页面外观。这些副作用即使没有返回值，也可能是页面需要的行为。',
      },
      {
        heading: '日志为什么消失了？',
        text: '把 `console` 加进 `drop` 后，esbuild 会直接删除日志调用。比如 `console.log(init())` 里的 `init()` 也不会再执行。',
      },
    ],
    sources: [
      { title: 'esbuild · Tree shaking 的工作原理', url: 'https://esbuild.github.io/api/#tree-shaking' },
      {
        title: 'esbuild · Tree shaking 与副作用',
        url: 'https://esbuild.github.io/api/#tree-shaking-and-side-effects',
      },
      { title: 'esbuild · drop 删除语句的行为', url: 'https://esbuild.github.io/api/#drop' },
    ],
  },
  '03': {
    title: '改了文案，为什么还要重新下载依赖？',
    intro: '如果文案和价格工具打进同一个文件，改一句话就会改变整个文件的哈希。拆开后，浏览器可以分别缓存。',
    sections: [
      {
        heading: '把变化频率不同的代码拆开',
        text: '第三方依赖常被统称为 `vendor`。Rollup 的 `manualChunks` 能把价格工具 `tiny-format` 拆成独立文件。',
      },
      {
        heading: '入口和分包分别命名',
        text: '`entryFileNames` 控制入口文件名，`chunkFileNames` 控制其他分包的文件名。只改文案时，入口应该换名，价格工具应该保留原名。',
      },
      {
        heading: '为什么还要升级一次依赖？',
        text: '浏览器按地址缓存文件。分包固定叫 `vendor.js` 时，只改文案的检查也能通过。可升级价格工具后地址没变，用户还会读到缓存里的旧版本。给 `chunkFileNames` 加上 `[hash]`，依赖的内容一变，文件名就变，入口中的导入路径也跟着更新。',
      },
    ],
    sources: [
      {
        title: 'Rollup · 手动分包 manualChunks',
        url: 'https://rollupjs.org/configuration-options/#output-manualchunks',
      },
      {
        title: 'Rollup · 入口文件命名',
        url: 'https://rollupjs.org/configuration-options/#output-entryfilenames',
      },
      {
        title: 'Rollup · 分包文件命名',
        url: 'https://rollupjs.org/configuration-options/#output-chunkfilenames',
      },
    ],
  },
}
