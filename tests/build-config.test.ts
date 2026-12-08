import { describe, expect, it } from 'vitest';
import viteConfig from '../vite.config';

// 回归用例：产物层面的两个坑必须在构建配置里守住
// 1. preact/hooks 会被内联，与标准 hooks 抢同一个 __H 槽位
// 2. 各子入口各打包一份 core，同一个 key 不共享状态
const resolveConfig = (mode: string) =>
  (viteConfig as unknown as (env: { mode: string }) => any)({ mode });

describe('Build Config', () => {
  it('框架依赖全部外部化，包括 preact/hooks', () => {
    const { external } = resolveConfig('preact-only').build.rollupOptions;
    expect(external('preact')).toBe(true);
    expect(external('preact/hooks')).toBe(true);
    expect(external('react')).toBe(true);
    expect(external('solid-js')).toBe(true);
    expect(external('svelte/store')).toBe(true);
    expect(external('@angular/core')).toBe(true);
    expect(external('@vue/reactivity')).toBe(true);
  });

  it('子入口把 core 指向包主入口，保证注册表唯一', () => {
    const plugin = resolveConfig('preact-only').plugins.find(
      (item: { name: string }) => item.name === 'externalize-core-to-package',
    );
    expect(plugin).toBeTruthy();

    for (const id of [
      '../core/storage',
      '../core/utils',
      '../core/types',
      '../adapters/vanilla',
    ]) {
      expect(plugin.resolveId(id)).toEqual({ id: 'ew-responsive-store', external: true });
    }

    expect(plugin.resolveId('react')).toBeNull();
    expect(plugin.resolveId('preact/hooks')).toBeNull();
  });

  it('主入口自带 core，不使用外部化插件', () => {
    const config = resolveConfig('production');
    expect(config.plugins).toEqual([]);
  });
});