/**
 * 各框架入口共享的导出集合。
 *
 * 七个入口原本各自复制这十几行核心导出，已经出现过漂移
 * （有的入口漏了 `StorageErrorOperation`，有的漏了返回值类型）。
 * 统一放在这里，入口只补充自己框架特有的部分。
 */
export {
  StorageManager,
  getStorageManager,
  retainStorageManager,
  releaseStorageManager,
  getRegisteredManagers,
  clearManagedStorage,
  clearStorageManagerRegistry,
  createStorageActions,
} from '../core/storage';

export { StoreType, ParseStrType } from '../core/types';
export type {
  ParseMode,
  StorageErrorOperation,
  StorageErrorContext,
  StorageUpdater,
  StorageActions,
  BaseStoreOptions,
  StorageReturn,
  SolidStorageReturn,
  AngularStorageReturn,
  IStorageManager,
} from '../core/types';

export { parseStr, isValidJSON, isStorageEnabled } from '../core/utils';

// 原生版本作为备用
export {
  useStorage as useVanillaStorage,
  GlobalStorageManager,
  globalStorage,
} from '../adapters/vanilla';