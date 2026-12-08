// Vue 专用入口
// 只包含 Vue 相关的依赖和功能

export * from './shared';
export type { VueStoreOptions } from '../core/types';

export { useStorage, useStorage as useVueStorage } from '../adapters/vue';