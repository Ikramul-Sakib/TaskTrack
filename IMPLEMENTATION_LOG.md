# TaskTrack implementation log

## Environment facts — Phase 1, 16 Dec 2026

| Check | Outcome |
|---|---|
| OS / shell | macOS 27.2.1 (26B131), arm64; /bin/zsh 5.9. |
| Node | Host v26.3.0; sandbox v20.13.1. Check the selected Expo SDK's supported Node version in the actual scaffold/build shell. |
| npm / package manager | Host npm 11.16.0, pnpm 10.34.9. Only lockfile: Frontend/pnpm-lock.yaml. Frontend/.mise.toml requests Node 22 and pnpm 10.34.3 for the web reference; no native lockfile. Sandbox npm probe denied (127). |
| Git | Host Git 2.53.0; git status --short: not a repository (128). No commit baseline; use SHA-256 manifest. |
| Java | Host java and javac 23.0.2; sandbox java launcher could not locate a runtime (1). Android build compatibility untested. |
| adb / connected devices | Host adb version and adb devices: command not found (127); connected-device inventory unavailable, not evidence of zero devices. |
| Emulator / AVDs | emulator -list-avds: command not found (127); AVD inventory unavailable. |
| Android SDK | ANDROID_HOME and ANDROID_SDK_ROOT unset; default macOS SDK directory absent. No SDK identified; installation elsewhere not ruled out. |

## Decisions

Read [specification v1.0](./docs/TaskTrack_Development_Specification%20(1).md) in full, including 0–D7. Read-only Figma source: [Frontend/](./Frontend/). Its only package is a Vite web app. No Expo dependency or app config exists; reserve `mobile/` for Phase 2 (CL-01), not created in Phase 1.

Specification BEHAVIOR wins over prototype behavior; Figma VISUALS win over specification tokens, except where they would break the 48 dp touch-target, contrast, or text-scaling requirements.

- CL-01: The native app directory is `mobile/` unless an Expo project already exists elsewhere in the workspace (then reuse it).
- CL-02: The Save button is disabled ONLY while a write is pending. Invalid input is reported inline when the user taps Save (specification C4 says Save is also disabled for invalid fields, which would make test T03 impossible to perform).
- CL-03: Title length is counted in Unicode code points (`Array.from(title).length`), the title is trimmed before saving, and the TextInput has no hard `maxLength` so that the validation message stays reachable. SQLite `length()` counts code points, JS `.length` counts UTF-16 units, and SQLite `trim()` only strips spaces.
- CL-04: Dates are validated arithmetically (days-in-month plus leap-year rule), not through `Date` parsing. Display uses an explicit month-name array (deterministic on Hermes). Picker `Date` objects are built at local 12:00 to avoid DST midnight gaps; only year/month/day are ever stored.
- CL-05: Android date selection uses the imperative `DateTimePickerAndroid.open(...)` API from `@react-native-community/datetimepicker`. A `dismissed` event leaves the draft unchanged.
- CL-06: Icons: use `lucide-react-native` + `react-native-svg` only if they install without peer-dependency conflicts against the installed React; otherwise use `@expo/vector-icons` (Feather set). Record the choice.
- CL-07: At most ONE React Native `Modal` is rendered at any time (task menu and add/edit form are mutually exclusive overlay states) to avoid Android modal-stacking glitches.
- CL-08: `SQLiteProvider` is wrapped in `React.Suspense` plus an error boundary. A database initialization failure shows an error with Retry (remounting the provider). No code may call `deleteDatabaseAsync`, `DROP TABLE`, or an unqualified `DELETE FROM tasks`.
- CL-09: All mutations are serialized by one global in-flight guard; there are no optimistic updates; a committed write followed by a failed refresh is handled separately from a failed write (retry = refresh only).
- CL-10: EAS cloud builds run only with explicit owner authorization (a line in the Phase 11 prompt). Otherwise deliver exact commands and the local-build alternative.
- CL-11: No package versions are pinned by the specification. As of December 2026 the newest stable Expo SDK is 58, and `create-expo-app@latest` selects the newest SDK. Verify what is actually installed and use that version's documentation. Do not rely on Expo Go for acceptance; the standalone APK is the acceptance target.
- CL-12: Unit tests use Jest via `jest-expo` and cover pure TypeScript. SQL behavior may additionally be verified against a desktop SQLite engine through a test-only adapter (label results accordingly). Persistence and offline behavior must be verified on a real Android emulator/device, otherwise marked NOT RUN.

## Additional findings

- The supplied specification has a “(1)” filename suffix; use the linked document without renaming it. D1 gives an eight-step outline; use the owner's twelve prompts for session boundaries.
- CL-02 resolves C4 vs T03; CL-04 supersedes B7's date round-trip validation. Do not adopt the web prototype's UTF-16 length or custom date picker.
- No Expo SDK or icon package has been installed or verified. CL-11's version statement is an owner clarification, not a detected workspace fact. Resolve and record the actual compatible SDK and icon choice during setup.
- Local Android execution is not available through the inspected tools. Persistence, offline, target sizes and performance remain unverified until tested on Android.

## Phase ledger

| Phase | Status | Evidence and handoff |
|---|---|---|
| 1 — Workspace and design analysis | COMPLETE | Inspected full specification, depth-3 tree, web source, package/config inventory and host tools. Reserved mobile/; captured [native design reference](./docs/DESIGN_REFERENCE.md) and [SHA-256 manifest](./docs/FIGMA_SOURCE_MANIFEST.txt). Node crypto used for sorted file hashes because sandbox Perl/shasum could not load. Verified 27 source files, all ten reference sections and three documentation additions only. No install, build, server or device test. Phase 2 may begin separately; check Node compatibility and plan Android tooling before device acceptance. |
| 2 — Expo initialization and tooling | COMPLETE | Created [mobile/](./mobile/) from blank-typescript on SDK 58. Strict TypeScript, Jest startup (zero tests), dependency alignment, public config, Doctor (20/20), and Android Hermes export all passed. All 27 Figma hashes matched before and after. Device smoke launch NOT RUN: adb and emulator unavailable. No APK or Phase 3 work. |

### Phase 2 reproducibility

Host: Node 26.3.0, npm 11.16.0; installed versions below are from `npm ls --depth=0`. Use the native npm lockfile, not the web export's pnpm lockfile.

| Runtime dependency | Installed | Purpose |
|---|---|---|
| expo | 58.1.3 | SDK 58 runtime and tooling |
| react | 19.3.0 | Component model |
| react-native | 0.88.2 | Native Android rendering |
| expo-status-bar | 58.0.6 | Dark status bar content on the white placeholder |
| expo-sqlite | 58.0.19 | Local database for later phases |
| @react-native-community/datetimepicker | 9.2.1 | Native deadline picker |
| react-native-safe-area-context | 5.11.1 | Keep content inside system insets |
| lucide-react-native | 1.92.0 | CL-06: installed without a peer conflict; no fallback needed |
| react-native-svg | 15.16.0 | Native rendering for Lucide icons |

| Development dependency | Installed | Purpose |
|---|---|---|
| typescript | 6.0.3 | Strict static checks |
| @types/react | 19.3.4 | Component and JSX types |
| jest | 30.5.2 | Unit test runner |
| jest-expo | 58.0.16 | Expo-compatible Jest preset |
| @types/jest | 30.0.0 | TypeScript test globals |

Scaffolded with create-expo-app, deferring npm install to a separate command. The generator initialized a nested Git repository and made its own template commit; no subsequent commit or push. Installed native modules with Expo, Lucide with npm, and Jest tooling with the [Expo testing guide](https://docs.expo.dev/develop/unit-testing/)'s `--dev` syntax. No peer overrides. Final npm install reported 26 moderate vulnerabilities, transitive deprecations and a pending optional watcher install script; no forced audit fix. These did not prevent validation.

All verification commands exited 0: `npm run typecheck`, `npm test -- --passWithNoTests`, `npx expo install --check`, `npx expo config --type public`, `npx --yes expo-doctor`, and `npx expo export --platform android` to a temporary directory. Metro bundled 605 modules into 1.5 MB Hermes bytecode; metadata verified and temporary output removed. Console color warnings did not affect export. Public config resolves TaskTrack / tasktrack, 1.0.0 (1), portrait/light, com.tasktrack.app, backup disabled, no remote update URL. Confirm package ID uniqueness before public distribution. Android launch and actual offline behavior are unverified.

### Phase 3 — Domain types, tokens and pure utilities: COMPLETE

Added B5 contracts, C5/Figma tokens, C6 messages, submit-time field validation, local-calendar arithmetic and picker conversion, derived task numbers, counters and labels. No UI, storage or dependency changes. Strict typecheck exited 0. Jest in band: 3/3 suites, 39/39 tests passed; date suite repeated in Asia/Dhaka, America/Los_Angeles and Pacific/Kiritimati: 1/1 suite and 18/18 tests in each, zero failures. Source scan found only epoch/no-argument Date constructors, no ISO conversion and no React imports in utilities. No Phase 3 blockers. Phase 4 not started.

### Phase 4 — Native Home presentation: COMPLETE

Added the native Home header, read-only counters, keyed FlatList, memoized cards, accessible manual status selector, one dismissible action menu, state views and inset-aware Add footer. The development-only fixture preview exercises add, simulated edit, status and confirmed delete in memory. No SQLite or form yet. The menu is centered rather than DOM-anchored; narrow/large-text layouts stack status controls. Strict typecheck passed, Jest passed 3 suites / 39 tests, Android export succeeded (2,942 modules, 4.3 MB Hermes bundle); temporary export deleted. Android visual, touch and font-scale checks NOT RUN: neither adb nor emulator on PATH. Phase 5 not started.

### Phase 5 — Add/Edit form: COMPLETE

Development preview now opens one shared form for adding or editing in memory. Each opening mounts a fresh draft; submit validates and trims input, guards concurrent writes synchronously, preserves failed drafts, and leaves successful closure to the parent. Picker 9.2.1 uses the supported onValueChange selection listener rather than deprecated onChange; dismiss has no draft update. Menu excluded while form visible. No database/network changes. Typecheck and all 39 tests (3 suites) passed; Android export succeeded (2,960 modules, 4.3 MB), temporary output removed. Device checks T03/T04/T05/T13, Back, keyboard and enlarged text NOT RUN: neither adb nor emulator available. Phase 6 not started.

### Phase 6 — SQLite initialization and repository: COMPLETE

Added schema version 1 exactly matching B4, WAL outside transactional migration, future-version refusal, bound CRUD and typed validation/not-found errors. SQLiteProvider uses Suspense inside an error boundary. Retry remounts its subtree and changes onInit identity to invalidate the installed provider's cached rejected promise. Existing preview remains in memory inside the provider until Phase 8.

Desktop SQL engine: host Node's built-in node:sqlite (no package installation needed); adapter lives exclusively under tests/helpers. Tests validate real SQL, NOT Android persistence. Final typecheck exited 0; Jest: 5 suites / 51 tests passed, zero failures. The initial typecheck needed a test-only reference to the existing Node typings, then passed. Android export succeeded: 2,993 modules, 4.4 MB Hermes bundle; temporary output removed. Static scan found only DELETE FROM tasks WHERE id = ?, no destructive resets, no node:sqlite imports under src and no any repository signatures. Device initialization/relaunch NOT RUN: adb/emulator unavailable. Phase 7 may begin separately.

### Phase 7 — Task operations and hook: COMPLETE

Added a framework-free task operations service with canonical-list refresh after committed writes, synchronous single-flight mutation protection, validated/no-op operations, typed result statuses, stale-read protection, load/refresh error states, retry-only refresh and disposal handling. Added the thin `useTasks` React hook and fake-repository tests for successes, invalid input, busy mutations, read concurrency, write failure, committed-refresh failure/retry, not-found, stale loads and disposal. Typecheck passed; Jest: 6 suites / 59 tests passed. Android export succeeded (2,993 modules, 4.4 MB Hermes bundle). UI rewiring remains deferred to the next phase.
