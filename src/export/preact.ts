// Preact 专用入口
// 只包含 Preact 相关的依赖和功能

export * from './shared';
export type { PreactStoreOptions } from '../core/types';

export { useStorage, useStorage as usePreactStorage } from '../adapters/preact';