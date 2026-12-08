// Svelte 专用入口
// 只包含 Svelte 相关的依赖和功能

export * from './shared';
export type { SvelteStoreOptions } from '../core/types';

export { useStorage, useStorage as useSvelteStorage } from '../adapters/svelte';
export type { SvelteStorage } from '../adapters/svelte';