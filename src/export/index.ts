// 根入口：原生 JavaScript 适配器
// 核心导出与各框架入口共用 shared，避免重复维护

export * from './shared';
export type { VanillaStoreOptions } from '../core/types';
export { useStorage } from '../adapters/vanilla';