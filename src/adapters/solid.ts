import { createSignal, onCleanup } from 'solid-js';
import { createStorageActions, getStorageManager, releaseStorageManager, retainStorageManager } from '../core/storage';
import {
  SolidStorageReturn,
  SolidStoreOptions,
  StorageUpdater,
} from '../core/types';

/**
 * Solid 版 useStorage，返回 `[accessor, setValue, actions]`。
 * 首项是信号访问器，读取时才建立依赖。
 * 同 key 的所有组件共享同一个管理器实例。
 */
export function useStorage<T>(
  key: string,
  initialValue: T | (() => T),
  options: SolidStoreOptions<T> = {},
): SolidStorageReturn<T> {
  const manager = getStorageManager<T>(key, initialValue, options);

  const [value, setSignal] = createSignal<T>(manager.getSnapshot(), {
    equals: Object.is,
  });

  const unsubscribe = manager.subscribe((next) => {
    setSignal(() => next);
  });
  retainStorageManager(manager.key, manager.storageType);

  onCleanup(() => {
    unsubscribe();
    releaseStorageManager(manager.key, manager.storageType);
  });

  const setValue = (next: StorageUpdater<T>) => manager.setValue(next);

  const actions = createStorageActions(key, manager);

  return [value, setValue, actions];
}
