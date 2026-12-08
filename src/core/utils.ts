import { ParseMode, ParseStrType, StoreType } from './types';

/** 是否处于浏览器环境（SSR 时为 false） */
export const isBrowser =
    typeof window !== 'undefined' && typeof window.document !== 'undefined';

export const isString = (value: unknown): value is string =>
    typeof value === 'string';

export const isFunction = (value: unknown): value is Function =>
    typeof value === 'function';

export const isObject = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object';

export const isNull = (value: unknown): value is null => value === null;

export const isUndefined = (value: unknown): value is undefined =>
    value === undefined;

/** 默认反序列化失败标记 */
export const PARSE_FAILED = Symbol('ew-responsive-store:parse-failed');

/**
 * 安全解析 JSON，失败返回 `PARSE_FAILED`。
 * 用独立哨兵而不是 `null`，因为 `JSON.parse('null')` 是合法的 `null`。
 */
const parseJSON = (raw: string): unknown | typeof PARSE_FAILED => {
    try {
        return JSON.parse(raw);
    } catch (error) {
        return PARSE_FAILED;
    }
};

/**
 * 统一的错误日志输出。
 * 用 `typeof` 判断是因为部分嵌入式引擎没有 `console`，
 * 直接引用未声明的标识符会抛 ReferenceError；SSR / Worker 下正常输出。
 */
export const logError = (message: string, error: unknown) => {
    if (typeof console !== 'undefined') {
        console.error(`[rds error]: ${message}`, error);
    }
};

/**
 * 解析字符串。
 * 注意：`ParseStrType.EVAL` 已废弃，严格 CSP 环境下请使用 `JSON` / `AUTO`。
 */
export const parseStr = <T>(
    str: string,
    type: ParseStrType = ParseStrType.JSON,
) => {
    try {
        if (type === ParseStrType.EVAL) {
            return new Function(`return ${str}`)() as T;
        }
        if (type === ParseStrType.AUTO) {
            const result = defaultDeserialize(str, 'auto');
            return (result === PARSE_FAILED ? null : result) as T;
        }
        return JSON.parse(str) as T;
    } catch (error) {
        logError(`parse data error, that is ${error}!`, error);
        return null;
    }
};

export const isValidJSON = (val: string) => parseJSON(val) !== PARSE_FAILED;

const storageStatus = new WeakMap<Storage, boolean>();

/**
 * 检测存储是否可用。
 * 结果按 Storage 实例缓存，避免每次写入测试 key。
 */
export const isStorageEnabled = (storage: Storage | null | undefined) => {
    if (!storage) return false;
    const cached = storageStatus.get(storage);
    if (cached !== undefined) return cached;

    let enabled = false;
    try {
        const key = `__rds_test__`;
        storage.setItem(key, '');
        storage.removeItem(key);
        enabled = true;
    } catch (error) {
        enabled = false;
    }
    storageStatus.set(storage, enabled);
    return enabled;
};

/** 获取浏览器存储区域，SSR 或访问被拒绝时返回 null */
export const getStorageArea = (type: StoreType): Storage | null => {
    if (!isBrowser) return null;
    try {
        return type === StoreType.SESSION ? window.sessionStorage : window.localStorage;
    } catch (error) {
        return null;
    }
};

/** 内存版 Storage，用于 SSR / 隐私模式 / 配额写满时的降级 */
export const createMemoryStorage = (): Storage => {
    const store = new Map<string, string>();
    const storage: Storage = {
        get length() {
            return store.size;
        },
        clear() {
            store.clear();
        },
        getItem(key: string) {
            return store.has(key) ? store.get(key)! : null;
        },
        key(index: number) {
            return Array.from(store.keys())[index] ?? null;
        },
        removeItem(key: string) {
            store.delete(key);
        },
        setItem(key: string, value: string) {
            store.set(key, String(value));
        },
    };
    return storage;
};

/** 默认相等判断：引用相同或 JSON 字符串相同则视为相等 */
export const defaultEquals = (a: unknown, b: unknown) => {
    if (Object.is(a, b)) return true;
    if (isFunction(a) || isFunction(b)) return false;
    const comparable = (value: unknown) => isObject(value) || Array.isArray(value);
    if (!comparable(a) || !comparable(b)) return false;
    try {
        return JSON.stringify(a) === JSON.stringify(b);
    } catch (error) {
        return false;
    }
};

/**
 * 默认序列化。
 * auto 模式下字符串原样存储，保证历史裸字符串读写一致。
 */
export const defaultSerialize = (
    value: unknown,
    parseMode: ParseMode = 'json',
): string | null => {
    if (parseMode === 'auto' && isString(value)) return value;
    try {
        const result = JSON.stringify(value);
        return result === undefined ? null : result;
    } catch (error) {
        return null;
    }
};

/**
 * 默认反序列化。
 * auto 模式下只对容器 / 带引号字符串尝试 JSON.parse，其余原样返回，
 * 避免 `'1'`、`'dark'` 这类历史数据被转成数字或丢失。
 */
export const defaultDeserialize = (
    raw: string,
    parseMode: ParseMode = 'json',
): unknown | typeof PARSE_FAILED => {
    if (parseMode === 'auto') {
        const trimmed = raw.trim();
        if (
            trimmed.startsWith('{') ||
            trimmed.startsWith('[') ||
            trimmed.startsWith('"')
        ) {
            const parsed = parseJSON(trimmed);
            // 解析失败时保留原始字符串，避免 `'dark'` 这类历史数据被丢弃
            return parsed === PARSE_FAILED ? raw : parsed;
        }
        return raw;
    }

    return parseJSON(raw);
};
