import { getCurrentScope, onScopeDispose, ref, watch, type Ref } from '@vue/reactivity';
import { getStorageManager, releaseStorageManager, retainStorageManager } from '../core/storage';
import { VueStoreOptions } from '../core/types';

/**
 * Vue 版 useStorage。
 *
 * - 同 key 的所有组件共享同一个管理器实例
 * - `deep`：是否深度监听对象内部变化（默认 true）
 * - `immediate`：是否在创建时立即把当前值写回存储（默认 false，值已经由存储初始化）
 * - 其余选项会透传给 Vue 的 `watch`
 */
export function useStorage<T>(
  key: string,
  initialValue: T | (() => T),
  options: VueStoreOptions<T> = {},
): Ref<T> {
  const { immediate = false, deep = true } = options;

  // 通用存储选项整体透传，不再逐项罗列：新增选项在 Vue 下会自动生效
  const manager = getStorageManager<T>(key, initialValue, options);

  const value = ref<T>(manager.getSnapshot()) as Ref<T>;

  if (immediate) {
    manager.setValue(value.value);
  }

  // 其余字段（含用户自定义的 watch 选项）一并透传，未知键会被 Vue 忽略；
  // 显式覆盖 deep / immediate，避免存储选项中的同名字段干扰监听行为
  const stopWatch = watch(value, (next) => manager.setValue(next as T), {
    ...options,
    deep,
    immediate: false,
  });

  const unsubscribe = manager.subscribe((next) => {
    if (Object.is(value.value, next)) return;
    value.value = next;
  });

  if (getCurrentScope()) {
    retainStorageManager(manager.key, manager.storageType);
    onScopeDispose(() => {
      stopWatch();
      unsubscribe();
      releaseStorageManager(manager.key, manager.storageType);
    });
  }

  return value;
}
