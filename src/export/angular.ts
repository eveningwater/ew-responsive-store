// Angular 专用入口
// 只包含 Angular 相关的依赖和功能

export * from './shared';
export type { AngularStoreOptions } from '../core/types';

export { useStorage, useStorage as useAngularStorage, StorageService } from '../adapters/angular';