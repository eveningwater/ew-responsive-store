import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { h, render } from 'preact';
import { useState } from 'preact/hooks';
import { act } from 'preact/test-utils';
import { useStorage } from '../src/export/preact';
import { clearStorageManagerRegistry } from '../src/core/storage';
import { installMockStorage, restoreStorage, silenceConsoleError } from './helpers';

// 回归用例：标准 hooks 与适配器 hooks 混用时，不能互相覆盖状态槽位。
// 曾经的产物内联了 preact/hooks，导致 useStorage 内部的 useMemo 覆盖首个状态槽，
// 父组件重渲染后标准 useState 返回的是 StorageManager。
describe('Preact Adapter (real hooks)', () => {
  let mocked: ReturnType<typeof installMockStorage>;
  let container: HTMLDivElement;
  let observed: { count: number; stored: string } | null = null;
  let forceUpdate: (() => void) | null = null;
  let setStored: ((value: string) => void) | null = null;

  function Child() {
    const [count, setCount] = useState(0);
    const [stored, updateStored] = useStorage('preact-runtime', 'a');
    observed = { count, stored };
    setCount(0);
    setStored = updateStored as (value: string) => void;
    return h('div', null, `${count}:${stored}`);
  }

  function Parent() {
    const [tick, setTick] = useState(0);
    forceUpdate = () => setTick((prev) => prev + 1);
    return h(Child, { tick });
  }

  beforeEach(() => {
    mocked = installMockStorage();
    silenceConsoleError();
    container = document.createElement('div');
    document.body.appendChild(container);
    observed = null;
    forceUpdate = null;
    setStored = null;
  });

  afterEach(() => {
    render(null, container);
    container.remove();
    clearStorageManagerRegistry();
    restoreStorage();
  });

  it('重渲染后标准 useState 仍返回数字', () => {
    act(() => render(h(Parent, null), container));
    expect(observed?.count).toBe(0);

    act(() => forceUpdate?.());
    expect(observed?.count).toBe(0);

    act(() => forceUpdate?.());
    expect(observed?.count).toBe(0);
  });

  it('适配器写入后标准状态与存储值同时正确', () => {
    act(() => render(h(Parent, null), container));
    expect(observed?.stored).toBe('a');

    act(() => setStored?.('b'));
    expect(mocked.local.storage.getItem('preact-runtime')).toBe('"b"');
    expect(observed?.stored).toBe('b');

    act(() => forceUpdate?.());
    expect(observed?.count).toBe(0);
    expect(observed?.stored).toBe('b');
  });
});