// Solid 专用入口
// 只包含 Solid 相关的依赖和功能

export * from './shared';
export type { SolidStoreOptions } from '../core/types';

export { useStorage, useStorage as useSolidStorage } from '../adapters/solid';