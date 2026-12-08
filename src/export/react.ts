// React 专用入口
// 只包含 React 相关的依赖和功能

export * from './shared';
export type { ReactStoreOptions } from '../core/types';

export { useStorage, useStorage as useReactStorage } from '../adapters/react';