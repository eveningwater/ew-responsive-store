// 仅引入类型，避免运行时依赖 vite，方便单测直接校验构建配置
import type { ConfigEnv, UserConfig } from "vite";

// package.json 是 "type": "module"，UMD 产物必须用 .cjs，否则 require() 会抛 ERR_REQUIRE_ESM
const libFileName = (name: string) => (format: string) =>
  `${name}.${format}.min.${format === "es" ? "js" : "cjs"}`;

// 包自身名称与 UMD 全局名，用于让子路径入口复用主入口的核心逻辑
const PACKAGE_NAME = "ew-responsive-store";
const UMD_NAME = "ew-responsive-data-store";

// 框架依赖必须外部化，否则会被打进产物（preact/hooks 曾因此被内联，
// 与 preact/hooks 抢占同一个 __H 槽位，导致标准 hooks 状态错乱）
const FRAMEWORK_EXTERNALS = [
  "@vue/reactivity",
  "react",
  "react-dom",
  "preact",
  "preact/hooks",
  "solid-js",
  "solid-js/store",
  "svelte/store",
  "@angular/core",
];

const FRAMEWORK_GLOBALS = {
  "@vue/reactivity": "VueReactivity",
  react: "React",
  "react-dom": "ReactDOM",
  preact: "Preact",
  "preact/hooks": "PreactHooks",
  "solid-js": "SolidJS",
  "solid-js/store": "SolidJSStore",
  "svelte/store": "SvelteStore",
  "@angular/core": "AngularCore",
};

// 核心模块：管理器注册表、工具函数、原生适配器
const isCoreImport = (id: string) =>
  id === PACKAGE_NAME ||
  id.includes("/src/core/") ||
  id.includes("/src/adapters/vanilla") ||
  /^\.\.?\/(core|adapters\/vanilla)/.test(id);

const ENTRIES: Record<string, string> = {
  index: "src/export/index.ts",
  react: "src/export/react.ts",
  vue: "src/export/vue.ts",
  preact: "src/export/preact.ts",
  solid: "src/export/solid.ts",
  svelte: "src/export/svelte.ts",
  angular: "src/export/angular.ts",
};

// https://vitejs.dev/config/
export default function config({ mode }: ConfigEnv): UserConfig {
  const name = mode.endsWith("-only") ? mode.replace("-only", "") : "index";
  const entry = ENTRIES[name];
  // 主入口需要打包核心逻辑；子路径入口必须把它指向主入口，
  // 否则每个产物各带一份注册表，同 key 无法共享状态。
  const bundlesCore = name === "index";

  return {
    plugins: bundlesCore
      ? []
      : [
          {
            name: "externalize-core-to-package",
            enforce: "pre" as const,
            // 把相对路径的 core 引用改写成对包主入口的引用，
            // 保证所有入口共享同一份管理器注册表
            resolveId(id: string) {
              if (isCoreImport(id)) {
                return { id: PACKAGE_NAME, external: true };
              }
              return null;
            },
          },
        ],
    build: {
      emptyOutDir: false, // 不清空输出目录，避免删除之前构建的文件
      lib: {
        name: UMD_NAME,
        entry,
        fileName: libFileName(name),
      },
      rollupOptions: {
        external: (id: string) => FRAMEWORK_EXTERNALS.includes(id),
        output: {
          globals: {
            ...FRAMEWORK_GLOBALS,
            ...(bundlesCore ? {} : { [PACKAGE_NAME]: UMD_NAME }),
          },
        },
      },
    },
  };
}