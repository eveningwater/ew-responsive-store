# Changelog

All notable changes to this project are documented on this page. This project adheres to [Semantic Versioning](https://semver.org/).

## [0.0.6] - 2026-12-08

A patch release focused on bundle structure, export consistency, and zero dependencies.

### Fixed

- **Missing `useStorage` in subpath entries**: the React, Vue, Preact, Solid, Svelte, and Angular entries only exported `useXxxStorage`, so the documented `import { useStorage } from 'ew-responsive-store/react'` returned `undefined`. Both names are now available, and the old aliases still work.
- **Preact bundles inlined `preact/hooks`**: `preact.es.min.js` and `preact.umd.min.cjs` only marked `preact` as external, so the whole of `preact/hooks` was bundled in and fought the standard hooks for the same `__H` slot. When a component called `useState` and then `useStorage`, a re-render made the standard `useState` return a `StorageManager`, throwing a `TypeError` on destructuring. `preact/hooks` is now externalized.
- **Every subpath entry bundled its own core**: the six adapter bundles each inlined the manager registry, so the root entry and `/react`, `/solid`, etc. held two separate registries. Writes for the same key were invisible across entries and each installed its own `storage` listener. Subpath entries now reference the package root, so the registry is global.
- **Wrong return type for Solid**: the `/solid` return type was declared as `StorageReturn<T>` (whose first item is `T`) while it actually returns a signal accessor, forcing callers to write `as unknown as Accessor<T>`. It is now `SolidStorageReturn<T>`.
- **Misplaced deprecation on `ParseStrType`**: `@deprecated` was attached to the whole enum, so `JSON`, `AUTO`, and the default `parseStr` usage were struck through by IDEs. It is now attached to the `EVAL` member only.

### Changed

- **Zero runtime dependencies**: removed `@ew-color-picker/utils` and `@vue/shared` and inlined the helpers in use; `peerDependencies` now contains only the 6 framework packages, all optional.
- **Consistent entry exports**: all seven entries share one export surface, fixing types such as `StorageErrorOperation` and `SolidStorageReturn` being available in some entries but not others.
- **Vue options passed through as a whole**: general options are no longer listed one by one, so new options take effect in Vue automatically; `deep` and `immediate` keep their existing semantics.
- **Unified error logging**: `parseStr` and the storage manager share one output path, so SSR / Worker environments are no longer silent.

### Build & Packaging

- Adapter bundles shrank from 14–18 KB to 1.4–2.0 KB uncompressed; the core logic now lives only in the root entry.
- Added build-config tests and a real Preact rendering regression test covering mixed standard/adapter hooks across re-renders and registry sharing between the root and subpath entries.
- Added a tag-triggered release pipeline: pushing a `v*` tag validates the version, runs tests, builds, and publishes to npm, skipping versions that are already published.

### Docs

- Rewrote the API reference: added general options, `StorageActions`, the low-level manager and recycling APIs, and SSR notes; corrected the React return value, the Vue `immediate` default, and the `parseStr` enums.
- Corrected the bundle size claim from "under 1 KB" to about 4 KB gzipped; documented the React 18+ requirement, `dedupe` for duplicate installs, dynamic key cleanup, and the Vue `effectScope` example.
- Moved legacy APIs into a dedicated section at the end and fixed Chinese navigation and dead in-page links.

### Known Limitations

- With `parse: 'auto'`, numbers and booleans are still written as JSON and may come back as strings; use the default `json` mode when strict types matter.

## [0.0.5] - 2026-11-16

A patch release focused on manager lifecycle cleanup.

### Added

- **Manager recycling**: `retainStorageManager` / `releaseStorageManager`. The registry decides whether to recycle based on the reference count and subscriber count, and defers removal to a microtask so React StrictMode's mount → unmount → remount does not drop an instance that is still in use.
- **Automatic release in adapters**: all 7 framework adapters release the manager on unmount. In Angular, even when `StorageService` is `providedIn: 'root'`, the caller component's `DestroyRef` is used; in Svelte, a recycled instance is re-acquired automatically on the next subscription.

### Fixed

- **`getSnapshot` wrote to storage during render**: version migration used to write back inside `getSnapshot`, violating the purity requirement of `useSyncExternalStore`. Migration results are now persisted on non-render paths such as subscribe, external changes, and `setValue`.
- **`console.error` was still emitted when `onError` was configured**: now only the callback runs.
- **Added `"./package.json"` to `exports`** for tooling that reads the package manifest.

## [0.0.4] - 2026-11-16

A refactoring release focused on stability, predictability, and packaging.

### Breaking Changes

- **Vue `immediate` now defaults to `false`**: the value is initialized from storage without an extra write on creation. Pass `immediate: true` explicitly if you want the initial value persisted immediately.
- **`ParseStrType.EVAL` is deprecated**: it relies on `new Function`, which throws under strict CSP (e.g. hardened Tauri / Electron). Use `JSON` or the new `AUTO` instead.
- **UMD artifacts now use the `.cjs` extension**: `main` and every `exports.require` entry have been updated. Importing by package name or subpath is unaffected; only direct references to the old UMD filenames need updating.

### Added

- **Shared instance per key**: every component using the same `key` and storage area shares one manager within a tab, so `setValue` syncs immediately.
- **Functional updates**: `setValue(prev => next)`, matching the React `useState` updater pattern.
- **`parse` mode**: `'json'` (default, strict JSON) and `'auto'` (keeps legacy raw strings such as `'dark'` and `'1'` readable).
- **`remove()` / `clear()`**: `remove()` deletes the current key and falls back to the initial value; `clear()` removes only keys owned by this library.
- **Versioned migration**: `version` + `migrate(oldValue, oldVersion)` upgrades stored data on read and writes it back.
- **Custom serialization**: `serializer` / `deserializer` for `Date`, `Map`, `Set`, etc. Returning `null` / `undefined` from `serializer` skips the write.
- **Equality check**: `equals(a, b)` defaults to reference or JSON string comparison and skips writes and notifications when values are equal.
- **Storage fallback and error hook**: `memoryFallback` (default `true`) switches to in-memory storage when storage is unavailable or a write fails; `onError({ key, storage, operation, error })` makes logging and reporting easy.
- **Richer adapter return values**: React / Preact / Solid return `[value, setValue, { key, remove, clear, manager }]`; the Svelte store adds `remove` / `clear` / `destroy`; Angular and Vanilla expose `setValue` / `updateValue` / `reset` / `remove` / `clear`.
- **SSR support**: the React adapter now uses `useSyncExternalStore`, and `getInitialSnapshot()` returns the initial value during server rendering.
- **Core exports**: `StorageManager`, `getStorageManager`, `getRegisteredManagers`, `clearManagedStorage`, `clearStorageManagerRegistry`, and related types.

### Fixed

- Multiple components using the same key in one tab no longer drift out of sync.
- Storage quota errors and `setItem` failures in Safari private mode no longer break state updates.
- Vue deep-watch in-place mutations (same reference) are now persisted.
- Accessing `window` during SSR no longer throws.
- Removing a key now also cleans up its version marker.
- Cross-tab `storage` events now handle `clear()` and version marker changes correctly.

### Tooling and Packaging

- Added a `files` whitelist so only `dist` and the READMEs are published.
- `sideEffects: false`; `types` is listed first in `exports` for better tree-shaking and type resolution.
- `peerDependencies.react` is now `>=18.0.0`, the self-dependency was removed, and the package has zero runtime dependencies.
- Expanded the behavior-level test matrix to cover same-tab multiple instances, cross-tab sync, SSR, key switching, functional updates, raw strings, quota errors, `clear`, and version migration.

## [0.0.3] - 2025-09-15

### Added

- **Multi-framework support**: adapters for React, Preact, Solid, Svelte, Angular, and Vanilla JavaScript.
- **Framework-specific entry points**: `ew-responsive-store/react`, `/vue`, `/preact`, `/solid`, `/svelte`, `/angular`, and `/vanilla`.
- **Unified API**: every framework exposes the same `useStorage` function name.

### Changed

- Framework dependencies moved to `peerDependencies` and are externalized from the bundle to keep the package small.
- `useReactStorage` from the legacy entry is replaced by `useStorage` imported from the React entry.

## [0.0.2] - 2025-02-17

### Changed

- Dependency and build configuration updates; stabilizes the 0.0.1 line.

## [0.0.1] - 2024-12-24

### Added

- First stable release: `useStorage` built on Vue's reactivity system, making `localStorage` / `sessionStorage` data reactive.
- Supports primitives, objects, and arrays, with `storage`, `deep`, and `immediate` options.
- Ships `parseStr`, `isValidJSON`, `isStorageEnabled`, and complete TypeScript types.

> Earlier `0.0.1-beta.0` through `0.0.1-beta.9` were pre-release iterations that mainly introduced the React `useReactStorage` hook, cross-tab synchronization, and type definitions, and are not listed individually.
