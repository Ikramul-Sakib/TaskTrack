# TaskTrack - Coding Agent Prompt Pack

**File:** TASKTRACK_CODING_AGENT_PROMPTS.md  
**Source document:** TaskTrack_Development_Specification.md (v1.0)  
**Target:** React Native + Expo + TypeScript + expo-sqlite, offline Android APK  
**Phases:** 12 sequential, standalone prompts

## How to use this pack

1. Put the specification at `docs/TaskTrack_Development_Specification.md` inside your VS Code workspace and put the exported Figma Make project in the same workspace (if you have none, Phase 1 records that and uses the specification wireframes instead).
2. Initialize git if you have not (`git init`) and commit after every accepted phase. This protects the work and lets you review each phase's diff.
3. Open a NEW agent chat for each phase, paste ONE prompt (the whole fenced block), and let the agent finish. Each prompt is self-contained, but the agents share state through `IMPLEMENTATION_LOG.md` at the workspace root.
4. Read each completion report before continuing. Start the next phase only when the acceptance criteria are met. If the agent reports NOT RUN for device tests, run the owner checklist yourself or continue with that limitation recorded.
5. Phase 11 contains the line `OWNER AUTHORIZATION FOR EAS CLOUD BUILD: NO`. Change it to YES only if you want the agent to start a cloud build with your logged-in Expo account.

---

# Part 1 - Documentation Review

## 1.1 Verdict

The specification is complete, internally consistent, and well scoped for a small personal app. The requirements (FR-01 to FR-15, BR-01 to BR-08, NFR-01 to NFR-10), the single-table schema, the six status transitions, the derived display numbering, and the 21-test matrix agree with each other. Your mandatory constraints (no WebView, no backend, no Firebase/Supabase/external APIs, no authentication, SQLite only, fully offline) match the specification's scope exclusions. **No requirement is removed or added.** The items below are clarifications and risk mitigations only; they are embedded in the relevant phase prompts and recorded as CL-01 to CL-12 in the progress ledger.

## 1.2 Findings and corrections

| ID | Finding | Risk | Resolution (where applied) |
|---|---|---|---|
| C-01 | Toolchain drift. The specification intentionally pins no versions. The newest stable Expo SDK is now 58 (released 15 Oct 2026, React Native 0.88), and Expo Go for a brand-new SDK can lag in the app stores. | APIs and package peers may differ from what the specification assumes; Expo Go may not match the SDK. | Use `npx expo install`, read the docs for the installed SDK, and do not rely on Expo Go. The standalone APK is the acceptance target (Phases 2, 11; CL-11). |
| C-02 | Icon library risk. `lucide-react-native` (+ `react-native-svg`) adds two dependencies for a handful of icons and has had peer-dependency friction with newer React versions. | `npm install` may fail or force a bad resolution. | Try it; on conflict fall back to `@expo/vector-icons` (ships with Expo). Never force-install (Phase 2; CL-06). |
| C-03 | Contradiction in C4: Save is 'disabled for invalid required fields' yet errors are 'shown on interaction', and T03 expects 'Save rejected; helpful error'. | A disabled button cannot be tapped, so T03 cannot be performed and users get no guidance. | Disable Save only while a write is pending; validate on tap with inline errors (Phase 5; CL-02). |
| C-04 | Title-length semantics differ between layers: SQLite `length()` counts code points, JS `.length` counts UTF-16 units, SQLite `trim()` strips only spaces. | Emoji/Bangla edge cases and odd whitespace could pass one layer and fail the other. | Validate in TypeScript by code points on the trimmed value and store the trimmed value; keep the SQL CHECK as a safety net (Phases 3, 6; CL-03). |
| C-05 | Date handling hardening. `new Date(y, m, d)` maps years 0-99 to 1900-1999, local midnight can be a nonexistent time in DST zones, and the SQL GLOB check validates only the shape. | Rare wrong-day bugs and silent acceptance of impossible dates. | Arithmetic calendar validation, picker dates at local 12:00, explicit month-name display array (Phase 3; CL-04). |
| C-06 | A 'row menu' with Edit/Delete is specified, but Android has no built-in popover, and stacking React Native Modals (menu then form) is a known source of glitches. | Flaky transitions between menu, form and delete confirmation. | Single overlay state so only one Modal renders; menu as one lightweight Modal; delete via `Alert` (Phases 4, 8; CL-07). |
| C-07 | Android edge-to-edge, system-bar styling, and keyboard behavior inside `Modal` changed across recent SDKs and are only described generically in C1/C4. | Header or buttons under system bars; keyboard hiding inputs. | Follow the installed SDK's guidance and verify on an emulator/device with the keyboard open and large fonts (Phases 4, 5, 9). |
| C-08 | `SQLiteProvider` requires Suspense (or `useSuspense={false}`), and the specification does not say how an init failure is retried. | Blank screen or unrecoverable error on a failed initialization. | Suspense + error boundary; Retry remounts the provider; database is never reset (Phase 6; CL-08). |
| C-09 | No test runner is named, and 'mocks alone do not establish persistence' needs a concrete plan. | Unit tests may never be written, or mocks may be mistaken for database tests. | Three layers: Jest unit tests (jest-expo), SQL tests on a desktop SQLite engine via a test-only adapter (clearly labeled), and device tests for persistence/offline (Phases 2, 3, 6, 10; CL-12). |
| C-10 | T20 (1,000 tasks) conflicts with 'no demo data in production' unless seeding is carefully isolated. | Test code could leak into the APK, or real data could be overwritten. | Temporary dev-only code, disposable install, removal verified by search/diff (Phase 9). |
| C-11 | EAS cloud builds need login and may consume quota; coding agents cannot (and must not) handle credentials. `eas.json` is best generated by the current CLI. | Agent stalls or starts an unwanted build. | Explicit owner-authorization line in the Phase 11 prompt, `build:configure` for `eas.json`, and a free local Gradle build as the alternative (Phase 11; CL-10). |
| C-12 | Directory layout is ambiguous: D2's `create-expo-app TaskTrack` creates a nested folder, while B2 says 'use the Expo root directly' if no Vite project exists. | Agent may scaffold on top of the Figma project or nest unpredictably. | Always use `mobile/` unless an Expo project already exists; Figma source stays untouched and is protected by a checksum manifest (Phases 1, 2; CL-01). |
| C-13 | Concurrency and recovery rules (B6) are only testable if the orchestration is separable from React; `isMutating` vs 'pending IDs' is left open. | Untested concurrency logic; inconsistent guards. | Plain-TS operations module + thin hook; one global synchronous in-flight guard (Phase 7; CL-09). |
| C-14 | The `INTERNET` permission is typically added by default in Expo/React Native Android builds, while NFR-08 says 'no network-dependent feature' and the spec says to avoid unnecessary permissions. | Apparent conflict between the offline goal and the manifest. | Audit and report it; do not remove without owner approval (it can matter for dev builds). Offline behavior is proven by T12/T21 (Phases 9, 11). |
| C-15 | Icon/splash assets are unspecified. | Build may fail or ship template placeholders unnoticed. | Use local template placeholders, verify adaptive-icon config, and flag branding as placeholder (Phase 11). |
| C-16 | Minor UX copy gaps: the header shows '4 tasks' but nothing covers '1 task'. | Grammatical glitch. | `taskCountLabel` helper with tests (Phase 3). |

## 1.3 Owner-approved clarifications (CL items)

These are copied into `IMPLEMENTATION_LOG.md` by the Phase 1 agent so every later phase honors them.

| ID | Clarification |
|---|---|
| CL-01 | The native app directory is `mobile/` unless an Expo project already exists elsewhere in the workspace (then reuse it). |
| CL-02 | The Save button is disabled ONLY while a write is pending. Invalid input is reported inline when the user taps Save (specification C4 says Save is also disabled for invalid fields, which would make test T03 impossible to perform). |
| CL-03 | Title length is counted in Unicode code points (`Array.from(title).length`), the title is trimmed before saving, and the TextInput has no hard `maxLength` so that the validation message stays reachable. SQLite `length()` counts code points, JS `.length` counts UTF-16 units, and SQLite `trim()` only strips spaces. |
| CL-04 | Dates are validated arithmetically (days-in-month plus leap-year rule), not through `Date` parsing. Display uses an explicit month-name array (deterministic on Hermes). Picker `Date` objects are built at local 12:00 to avoid DST midnight gaps; only year/month/day are ever stored. |
| CL-05 | Android date selection uses the imperative `DateTimePickerAndroid.open(...)` API from `@react-native-community/datetimepicker`. A `dismissed` event leaves the draft unchanged. |
| CL-06 | Icons: use `lucide-react-native` + `react-native-svg` only if they install without peer-dependency conflicts against the installed React; otherwise use `@expo/vector-icons` (Feather set). Record the choice. |
| CL-07 | At most ONE React Native `Modal` is rendered at any time (task menu and add/edit form are mutually exclusive overlay states) to avoid Android modal-stacking glitches. |
| CL-08 | `SQLiteProvider` is wrapped in `React.Suspense` plus an error boundary. A database initialization failure shows an error with Retry (remounting the provider). No code may call `deleteDatabaseAsync`, `DROP TABLE`, or an unqualified `DELETE FROM tasks`. |
| CL-09 | All mutations are serialized by one global in-flight guard; there are no optimistic updates; a committed write followed by a failed refresh is handled separately from a failed write (retry = refresh only). |
| CL-10 | EAS cloud builds run only with explicit owner authorization (a line in the Phase 11 prompt). Otherwise deliver exact commands and the local-build alternative. |
| CL-11 | No package versions are pinned by the specification. As of December 2026 the newest stable Expo SDK is 58, and `create-expo-app@latest` selects the newest SDK. Verify what is actually installed and use that version's documentation. Do not rely on Expo Go for acceptance; the standalone APK is the acceptance target. |
| CL-12 | Unit tests use Jest via `jest-expo` and cover pure TypeScript. SQL behavior may additionally be verified against a desktop SQLite engine through a test-only adapter (label results accordingly). Persistence and offline behavior must be verified on a real Android emulator/device, otherwise marked NOT RUN. |

---

# Part 2 - Development Roadmap

| # | Phase | Depends on | Main outcome |
|---|---|---|---|
| 1 | Workspace, Specification and Figma Source Analysis | None | Read-only discovery; ledger, design reference, environment facts. |
| 2 | Expo Project Initialization and Tooling | Phase 1 | Create/reuse Expo TS project, compatible deps, strict TS, Jest, base config. |
| 3 | Domain Foundations: Types, Design Tokens, Dates, Validation, Task Logic | Phase 2 | Pure TypeScript utilities with unit tests (dates, validation, numbering, counts). |
| 4 | Native Home Screen UI (Presentational Components) | Phases 2, 3 | Convert Figma Home layout to native components with temporary preview data. |
| 5 | Add/Edit Task Modal and Native Deadline Picker | Phases 3, 4 | Form modal, draft state, validation messages, Android date picker. |
| 6 | SQLite Initialization, Migrations and Task Repository | Phases 2, 3 | expo-sqlite provider, versioned migration, bound-SQL CRUD, SQL tests. |
| 7 | Task Operations Layer and useTasks Hook | Phases 3, 6 | Serialized mutations, reconcile-after-commit, status no-op, refresh-only retry. |
| 8 | UI, Controller and SQLite Integration (Full CRUD Flows) | Phases 4, 5, 6, 7 | Wire everything together, delete preview data, complete add/edit/status/delete. |
| 9 | Hardening: Errors, Accessibility, Responsiveness, Offline and Privacy Audit | Phase 8 | Quality pass: a11y, safe areas, keyboard, offline/permissions audit, performance. |
| 10 | Full Test Execution and Bug Fixing | Phase 9 | Run T01-T21 and unit suites honestly; fix defects; produce TEST_REPORT.md. |
| 11 | Android Configuration and Standalone APK Generation | Phase 10 | Finalize app.json/eas.json, build the release APK (EAS or local), verify offline. |
| 12 | Final Verification, Documentation and Delivery Report | Phases 1-11 | README, requirement traceability, clean-up, final regression, handover. |

```mermaid
flowchart TD
    P1[1 Workspace and Figma analysis] --> P2[2 Expo project and tooling]
    P2 --> P3[3 Types, tokens, dates, validation, logic]
    P3 --> P4[4 Native Home UI]
    P3 --> P6[6 SQLite and repository]
    P4 --> P5[5 Add/Edit modal and date picker]
    P6 --> P7[7 Task operations and useTasks]
    P5 --> P8[8 Integration: full CRUD]
    P7 --> P8
    P8 --> P9[9 Hardening and audits]
    P9 --> P10[10 Full test run and bug fixes]
    P10 --> P11[11 Android config and APK]
    P11 --> P12[12 Final verification and handover]
```

Notes:

- Run the phases in numeric order. Phases 4-5 (UI) and 6-7 (data) have no hard dependency on each other, but running them in order keeps each agent session small and the log consistent.
- Phase 8 is the first point where the whole app works end to end; Phases 9-12 prove and package it.
- Coverage of your required topics: Figma source analysis (1), Expo initialization (2), native UI conversion (4-5), SQLite configuration (6), task CRUD (6-8), automatic sequential numbering (3, 8), status management (4, 7, 8), submission deadline management (3, 5), UI/database integration (8), offline functionality and persistence (6, 9, 11), error handling and validation (3, 5, 7, 9), testing and bug fixing (3, 6, 7, 10), APK configuration and generation (11), final verification (12).

---

# Part 3 - Coding Agent Prompts

Each prompt below is inside a fenced block. Copy everything inside the block.


## Prompt 1 - Workspace, Specification and Figma Source Analysis

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 1 OF 12: WORKSPACE, SPECIFICATION AND FIGMA SOURCE ANALYSIS

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Establish the facts before any application code is written: understand the specification, analyze the existing Figma Make source, detect the development environment, decide the native app directory, extract a design reference, and create the progress ledger. This phase must NOT create the Expo project and must NOT modify any existing source file.

## 3. Prerequisites and dependencies
- The specification file is inside the workspace (preferably `docs/TaskTrack_Development_Specification.md`).
- The exported Figma Make project (React + Vite + TypeScript) is inside the workspace. If the owner has none, record that fact (see requirements).
- No earlier phase is required.

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Print the workspace tree to depth 3 (ignore `node_modules`, `.git`, `dist`, `build`).
- Read the ENTIRE specification (Section 0 through D7) before doing anything else.
- Identify the operating system and shell, `node -v`, `npm -v`, the package manager (lockfile present), and `git status --short` if the workspace is a git repository.
- Check tooling availability WITHOUT installing anything: `java -version`, `adb version`, `adb devices`, `emulator -list-avds` (or the OS equivalents), and the `ANDROID_HOME` / `ANDROID_SDK_ROOT` variables.
- Locate the Figma Make project (a `package.json` that depends on `vite`, its `src/`, style files, Tailwind or theme configuration, component files).
- Detect any existing Expo project (`app.json` / `app.config.*`, or an `expo` dependency).

## 5. Implementation requirements
1. Create `IMPLEMENTATION_LOG.md` at the workspace root with: a title, an environment-facts table (OS, shell, Node, npm/package manager, git, Java, adb, connected devices, available emulators, Android SDK path, outcome of each check), a Decisions section, and an empty Phase Ledger.
2. Decide and record the native app directory: reuse an existing Expo project directory if one exists, otherwise `mobile/` (it will be created in Phase 2). Record the rationale (CL-01).
3. Record the Figma source directory. Create `docs/FIGMA_SOURCE_MANIFEST.txt` containing a SHA-256 checksum for every file of the Figma source (exclude `node_modules`, `dist`, `build`, `.git`) so later phases can prove it is unchanged. If git is present, also record the current commit or status. Use whichever tooling works in the detected shell (git, or a small throw-away Node script that you do not leave in the repository).
4. Analyze the Figma source read-only and write `docs/DESIGN_REFERENCE.md` with these sections: (a) screen and component inventory with file paths; (b) Home layout: header, summary cells, list header, card anatomy, add button; (c) Add/Edit modal anatomy; (d) task menu and delete-confirmation design; (e) empty, loading and error states if present; (f) design tokens actually used (hex colors, font family/sizes/weights, spacing, radii, shadows, icon names) with a comparison table against specification Section C5, flagging every difference; (g) prototype behavior that DIFFERS from the specification (automatic status changes, filters, extra screens, input types, localStorage use, demo data, etc.); (h) web-only libraries and patterns that must NOT be ported (Tailwind classes, shadcn/Radix, motion libraries, react-router, DOM APIs); (i) a mapping table from the actual web components to React Native equivalents following specification Section C7; (j) assets (images, fonts) found and whether they are needed.
5. Record the precedence rule in the log: specification BEHAVIOR wins over prototype behavior; Figma VISUALS win over specification tokens, except where they would break the 48 dp touch-target, contrast, or text-scaling requirements.
6. If no Figma source exists, record that, and document the specification wireframes and tokens (Sections C3-C5) as the fallback design reference inside `docs/DESIGN_REFERENCE.md`.
7. Copy the owner-approved clarifications below into the Decisions section of `IMPLEMENTATION_LOG.md` verbatim (IDs included) so that every later phase honors them:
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
8. If you discover further specification problems that affect implementation (contradictions, missing requirements, version or compatibility risks), list them in the log under 'Additional findings'. Do not change the specification file.

## 6. Files to create or modify
- CREATE `IMPLEMENTATION_LOG.md` (workspace root).
- CREATE `docs/DESIGN_REFERENCE.md`.
- CREATE `docs/FIGMA_SOURCE_MANIFEST.txt`.
- Do NOT modify or create anything inside the Figma source directory or anywhere else.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Read-only analysis: no `npm install`, no builds, and no dev servers inside the Figma project.
- Do not install global tools. Only record what is present or missing.
- Do not create the Expo project in this phase.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- There is no runnable application change in this phase. The deliverables are documents and a verified understanding of the workspace.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `node -v`, `npm -v`, `git status --short` (if a repo), `java -version`, `adb version`, `adb devices`, `emulator -list-avds` (adapt to the OS; record failures as 'not available').
- Commands to list the workspace tree and compute the checksum manifest.

## 10. Testing and verification requirements
- Re-compute the Figma checksums after writing your documents and confirm they match the manifest (state the result).
- Confirm (via `git status` or a directory comparison) that only the three files listed above were created.
- Re-read `docs/DESIGN_REFERENCE.md` and confirm every section (a)-(j) is present and based on files you actually read.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. `IMPLEMENTATION_LOG.md` exists with environment facts, the native app directory decision, and CL-01 to CL-12.
2. `docs/DESIGN_REFERENCE.md` exists with sections (a)-(j) (or the documented fallback).
3. `docs/FIGMA_SOURCE_MANIFEST.txt` exists and verifies cleanly against the untouched source.
4. No existing file was modified; no dependencies were installed.
5. Environment limitations (no emulator, no Android SDK, no JDK, no device) are explicitly recorded so later phases can mark device tests NOT RUN honestly.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: Include the environment-facts table and the chosen native app directory in the report.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 2 - Expo Project Initialization and Tooling

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 2 OF 12: EXPO PROJECT INITIALIZATION AND TOOLING

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Create (or reuse) the React Native + Expo + TypeScript project in the native app directory, install only the compatible dependencies the specification calls for, configure strict TypeScript and Jest, apply the base Android configuration, and prove that the project type-checks and bundles for Android.

## 3. Prerequisites and dependencies
- Phase 1 is complete: `IMPLEMENTATION_LOG.md` names the native app directory and records the environment.
- Node and npm are available (from Phase 1 facts). Network access is needed for installing packages (build-time only).

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md` (decisions CL-01, CL-06, CL-11, CL-12) and specification sections B1, B2, D2, D3.
- Check whether the native app directory already exists and what it contains. If an Expo project exists, read its `package.json`, `app.json`, `tsconfig.json` and reuse it instead of scaffolding.
- Confirm the Figma source is untouched (compare with `docs/FIGMA_SOURCE_MANIFEST.txt`).

## 5. Implementation requirements
1. If no Expo project exists: from the workspace root run `npx create-expo-app@latest mobile --template blank-typescript` (use the recorded directory name; if that template name no longer exists, pick the minimal TypeScript template WITHOUT Expo Router, tabs, or example screens and record the change). Never scaffold on top of existing files.
2. Record the installed versions of `expo`, `react-native`, `react`, `typescript`, Node, and npm in `IMPLEMENTATION_LOG.md`.
3. Install runtime dependencies with `npx expo install`: `expo-sqlite`, `@react-native-community/datetimepicker`, `react-native-safe-area-context`, and `expo-status-bar` (if absent). Icons per CL-06: try `npx expo install react-native-svg` then `npm install lucide-react-native`; if npm reports a peer-dependency conflict, do NOT force it - install `@expo/vector-icons` instead and record the decision.
4. Install dev dependencies for testing with `npx expo install jest-expo jest @types/jest -- --save-dev` (follow the current Expo testing guide for the installed SDK). Add npm scripts `typecheck` (`tsc --noEmit`) and `test` (`jest`), and Jest config using the `jest-expo` preset with `tests/**/*.test.ts` as the test match. Verify Jest starts with zero tests (`--passWithNoTests`).
5. TypeScript: ensure `"strict": true` is explicitly set in `tsconfig.json` while keeping the Expo base config.
6. Merge into `app.json` without removing unrelated template settings: `name` TaskTrack, `slug` tasktrack, `version` 1.0.0, `orientation` portrait, `userInterfaceStyle` light, `android.package` com.tasktrack.app (proposed id; flag it as 'confirm uniqueness before public distribution'), `android.versionCode` 1, `android.allowBackup` false. Do not add `expo-updates` or any remote update URL. Verify every field against the installed SDK's config schema (`npx expo config --type public`).
7. Replace the template's `App.tsx` with a minimal placeholder: a `SafeAreaProvider` containing a screen that renders the text `TaskTrack` (temporary; later phases replace it). Remove template boilerplate that is no longer used.
8. Ensure the app directory's `.gitignore` covers `node_modules`, `.expo`, `dist`, `*.apk`, `*.aab`, `*.jks`, `*.keystore`.
9. Do not add any other libraries (no navigation, state-management, UI-kit, networking, or storage libraries).

## 6. Files to create or modify
- CREATE the Expo project in the native app directory (`package.json`, `app.json`, `tsconfig.json`, `App.tsx`, template assets, lockfile).
- MODIFY `app.json`, `tsconfig.json`, `package.json` (scripts, Jest config), `App.tsx`, `.gitignore`.
- MODIFY `IMPLEMENTATION_LOG.md` (versions, icon-library decision, phase entry).

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Do not touch the Figma source. Do not install anything inside it.
- Use the package manager that the project already uses (npm if none).
- Do not use `--force` / `--legacy-peer-deps`; report conflicts instead.
- Do not request Android permissions. Do not enable any network-dependent configuration.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- The app launches (when run) to a plain white screen showing the title `TaskTrack` with no crash. No database or task functionality exists yet.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npx create-expo-app@latest mobile --template blank-typescript` (only if no Expo project exists)
- `npx expo install expo-sqlite @react-native-community/datetimepicker react-native-safe-area-context expo-status-bar`
- Icon installation per CL-06
- `npx expo install jest-expo jest @types/jest -- --save-dev`
- `npm run typecheck`  |  `npm test -- --passWithNoTests`
- `npx expo install --check`  |  `npx expo-doctor`  |  `npx expo config --type public`
- `npx expo export --platform android --output-dir <temporary directory>` then delete that temporary directory.
- If (and only if) an emulator or device is available and its Expo Go / runtime matches the installed SDK: `npx expo start --android` smoke launch.

## 10. Testing and verification requirements
- TypeScript check passes with zero errors.
- `expo-doctor` and `expo install --check` report no blocking problems (document any warnings and why they are acceptable).
- The Android bundle export succeeds (this proves Metro can bundle the project without a device).
- Resolved config shows the expected package, version, orientation, and `allowBackup: false`.
- Device smoke launch: PASS/FAIL if available, otherwise NOT RUN with reason.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. A strict-TypeScript Expo project exists in the recorded directory with the specified dependencies only.
2. `npm run typecheck`, the Jest startup, and the Android export all succeed (or failures are reported as blockers).
3. `app.json` contains the required fields and no remote-update configuration.
4. The icon library decision (lucide vs `@expo/vector-icons`) and all installed versions are recorded.
5. Figma source is verified unchanged.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: List the final dependency and devDependency lists and justify each in one line.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 3 - Domain Foundations: Types, Design Tokens, Dates, Validation, Task Logic

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 3 OF 12: DOMAIN FOUNDATIONS: TYPES, DESIGN TOKENS, DATES, VALIDATION, TASK LOGIC

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Implement the framework-free building blocks that every later phase relies on - task types, design tokens, local-calendar date utilities (deadline management), validation, display numbering, and status counters - together with thorough unit tests.

## 3. Prerequisites and dependencies
- Phase 2 is complete: the Expo project exists, `npm run typecheck` and Jest work.
- `docs/DESIGN_REFERENCE.md` exists (for token values that differ from the specification).

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md` (especially CL-02, CL-03, CL-04), specification sections A3-A4, B5, B7, C5, C6, D4, and `docs/DESIGN_REFERENCE.md` section (f).
- Inspect the current `src/` and `tests/` directories to avoid duplicating or overwriting anything.

## 5. Implementation requirements
1. `src/types/task.ts`: export `TASK_STATUSES` (`['Not Done','Done','Uploaded'] as const`), `TaskStatus`, `Task`, `TaskInput`, and `TaskRepository` exactly as in specification B5.
2. `src/constants/theme.ts`: design tokens from specification C5 (colors, spacing scale 4/8/12/16/24/32, radii, typography scale, minimum touch target 48), plus a status-style map (selected background/text per status; inactive style). Where `docs/DESIGN_REFERENCE.md` shows a deliberate, accessible Figma difference, use the Figma value and note it in a comment.
3. `src/constants/messages.ts`: all user-facing microcopy from specification C6 as constants (exact strings, including the curly quotes in the delete message).
4. `src/utils/dates.ts` (pure, no React Native imports): `toDateString(date: Date)` using LOCAL getters with zero padding; `isValidDateString(s)` / `parseDateString(s)` that validate the strict `YYYY-MM-DD` shape and the real calendar by arithmetic (month 1-12, days per month, leap-year rule: divisible by 4, except centuries unless divisible by 400) - never by `new Date(string)` or `toISOString()`; `dateStringToPickerDate(s)` returning a local `Date` at 12:00; `formatDisplayDate(s)` returning `DD MMM YYYY` from an explicit month-name array; `todayDateString()`.
5. `src/utils/validation.ts` (pure): `validateTitle(raw)` (trim, count Unicode code points with `Array.from`, 1-150, message from constants), `validateStatus`, `isTaskStatus` (whitelist from `TASK_STATUSES`), `validateDate`, and `validateTaskInput(input)` returning either a normalized `TaskInput` (trimmed title) or per-field error messages.
6. `src/utils/taskLogic.ts` (pure): `formatTaskNumber(index)` -> `01`, `02`, ... `09`, `10`, ... `100` (zero-pad to 2, larger numbers unchanged; input is a zero-based index); `countByStatus(tasks)` -> counts for all three statuses (zeros included; sum equals length); `taskCountLabel(n)` -> `1 task` / `N tasks`.
7. Unit tests in `tests/dates.test.ts`, `tests/validation.test.ts`, `tests/taskLogic.test.ts` (see Testing). Tests must not depend on React Native.

## 6. Files to create or modify
- CREATE `src/types/task.ts`, `src/constants/theme.ts`, `src/constants/messages.ts`.
- CREATE `src/utils/dates.ts`, `src/utils/validation.ts`, `src/utils/taskLogic.ts`.
- CREATE `tests/dates.test.ts`, `tests/validation.test.ts`, `tests/taskLogic.test.ts`.
- MODIFY `IMPLEMENTATION_LOG.md`. Do not change `App.tsx` in this phase.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Utilities in `src/utils` must be pure TypeScript with no React Native, Expo, or React imports.
- Never use `toISOString().slice(0, 10)` or `new Date('YYYY-MM-DD')` anywhere (they shift dates across time zones).
- Persisted/validated date strings are exactly `YYYY-MM-DD`; reject `2026-12-5`, `2026/12/05`, whitespace, and empty strings. Year `0000` is invalid.
- Do not store or compute display numbers anywhere except from list position.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- No visible UI change. The utilities define the exact rules the UI and database layers will use: trimming, 150-character limit, real calendar dates, status whitelist, two-digit numbering, and counter math.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`
- `npm test`
- Time-zone runs of the date tests, for example with the `TZ` environment variable set to `Asia/Dhaka`, `America/Los_Angeles`, and `Pacific/Kiritimati` (use the syntax valid for the detected shell; if the OS ignores `TZ`, mark the time-zone run NOT RUN).

## 10. Testing and verification requirements
- Dates: `2024-02-29` valid; `2023-02-29`, `1900-02-29`, `2026-02-30`, `2026-13-01`, `2026-00-10`, `2026-04-31`, `2026-12-5`, `` (empty), and `0000-01-01` invalid; `2000-02-29` valid; round trip `toDateString(dateStringToPickerDate(x)) === x` for edge dates (year ends, leap day); `formatDisplayDate('2026-12-15') === '15 Dec 2026'`; stable results under the three `TZ` values.
- Validation: blank, whitespace-only, 151-code-point title rejected; 150-code-point title accepted; title is trimmed; a 150-emoji title counts as 150 (code points); Bangla text, quotes, and SQL-looking text accepted unchanged; unknown status rejected.
- Task logic: `formatTaskNumber(0)==='01'`, `(8)==='09'`, `(9)==='10'`, `(98)==='99'`, `(99)==='100'`, `(100)==='101'`; counts sum to length; empty list gives 0/0/0; `taskCountLabel(1)==='1 task'`.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. All listed files exist and `npm run typecheck` reports zero errors.
2. All unit tests pass, including the time-zone runs (or those runs are honestly marked NOT RUN with a reason).
3. A search of `src` finds no `toISOString` date handling and no `new Date(` call on a date-only string.
4. `src/utils` has no React/React Native imports.
5. Behavior matches CL-02/CL-03/CL-04 and specification A3-A4.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: Include the exact test counts (suites, tests, pass/fail) from the real Jest output.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 4 - Native Home Screen UI (Presentational Components)

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 4 OF 12: NATIVE HOME SCREEN UI (PRESENTATIONAL COMPONENTS)

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Recreate the Figma Make Home screen with native React Native components: header, status summary, task list, task card with status selector and task menu, empty/loading/error states, and the Add button. Components are presentational (props in, callbacks out) and are visually checked with TEMPORARY preview data. No database access yet.

## 3. Prerequisites and dependencies
- Phase 3 is complete (tokens, messages, utilities, tests passing).
- `docs/DESIGN_REFERENCE.md` documents the Figma layout and token differences.

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md` (CL-06, CL-07), `docs/DESIGN_REFERENCE.md`, specification sections B3, C1-C7.
- Open the relevant Figma source files READ-ONLY to compare spacing, hierarchy and icons while building. Do not copy browser code.
- Inspect `src/constants/theme.ts`, `messages.ts`, and `src/utils/taskLogic.ts` and reuse them.

## 5. Implementation requirements
1. `src/components/StatusSelector.tsx`: three equal-width (`flex: 1`) Pressables labeled Not Done / Done / Uploaded; exactly one visually selected using the status style map (color PLUS visible text; optional check icon when space allows); minimum 48 dp height; labels may wrap rather than clip; props `value`, `onChange(status)`, `disabled`, `taskTitle` (for accessibility labels like `Mark ML Assignment as Done`); expose `accessibilityRole="button"` with `accessibilityState={{ selected, disabled }}`; selecting the already-selected status calls nothing.
2. `src/components/TaskCard.tsx` (wrap in `React.memo`): serial badge from `formatTaskNumber`, wrapping title (multi-line allowed), menu trigger button (48x48 dp, accessible label such as `Task options for <title>`), `Due: DD MMM YYYY` row using `formatDisplayDate`, and the `StatusSelector`. Props: `task`, `displayNumber`, `disabled`, `onStatusChange(id, status)`, `onOpenMenu(task)`. Use stable callbacks and avoid per-render inline closures that defeat memoization.
3. `src/components/TaskMenu.tsx`: a lightweight menu containing ONLY `Edit` and `Delete` actions (48 dp rows). Render it as a single transparent RN `Modal` (tap-outside and Android Back dismiss via `onRequestClose`). Follow CL-07: it must be possible to render the menu or the form, never both.
4. `src/components/TaskSummary.tsx`: three equal-width NON-interactive count cells (Not Done / Done / Uploaded) taking `counts` as a prop.
5. `src/components/EmptyState.tsx` (`No tasks yet` / `Add your first task to get started.`) and `src/components/ErrorState.tsx` (message plus Retry button; reusable for read failures and for the committed-but-refresh-failed banner variant).
6. `src/screens/HomeScreen.tsx`: presentational layout using the safe-area top inset; title `TaskTrack`, subtitle `Manage your tasks`; `TaskSummary`; `My Tasks` header with `taskCountLabel`; a `FlatList` (keyExtractor `String(task.id)`, number derived from the item index, bottom padding so the last card is not hidden); loading state (`Loading tasks…` + ActivityIndicator); empty state; error state; and an `Add New Task` button that stays above the bottom system inset. Props include `tasks`, `isLoading`, `loadError`, `isBusy`, `onAdd`, `onStatusChange`, `onEdit`, `onDelete`, `onRetry`. All colors/spacing come from `theme.ts`.
7. TEMPORARY preview data: create `src/dev/previewTasks.ts` (clearly headed `TEMPORARY - REMOVED IN PHASE 8`) and a temporary switch in `App.tsx` that renders `HomeScreen` with that data in `__DEV__` only, with in-memory callbacks that merely update React state so the layout and the menu can be exercised. This is the only place demo data may exist, and it will be deleted in Phase 8.
8. Honor system text scaling: do not clamp font scaling; verify layouts tolerate large text by wrapping.
9. Icons per the decision recorded in Phase 2 (CL-06).

## 6. Files to create or modify
- CREATE `src/components/StatusSelector.tsx`, `TaskCard.tsx`, `TaskMenu.tsx`, `TaskSummary.tsx`, `EmptyState.tsx`, `ErrorState.tsx`.
- CREATE `src/screens/HomeScreen.tsx`, `src/dev/previewTasks.ts` (temporary).
- MODIFY `App.tsx`, `IMPLEMENTATION_LOG.md`.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- No SQLite/database imports in these components. No business rules beyond display formatting.
- No navigation library; Home is the only screen (the modal comes in Phase 5).
- Touch targets must be at least 48 x 48 dp; do not rely on color alone to show selection.
- No browser concepts, no WebView, no copied web code.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- With preview data the Home screen shows the header, three counters, the numbered cards with due dates and a three-way status selector, and the Add button. Tapping a status updates the preview state only. The `⋮` menu opens a menu with Edit and Delete (callbacks are no-ops or log-free stubs in this phase). With an empty list the empty state appears; with `loadError` set the error state with Retry appears.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`  |  `npm test`
- `npx expo export --platform android --output-dir <temporary directory>` then delete that directory.
- If an emulator/device is available: run the app and inspect the screen visually against `docs/DESIGN_REFERENCE.md` (include a note of what you compared).

## 10. Testing and verification requirements
- Type-check and unit tests still pass (no regressions).
- The Android bundle export succeeds.
- Visual check on emulator/device, if available: header/safe-area, counters, card layout, long titles wrapping, 1-line and 3-line titles, large system font, Add button above the navigation bar. If unavailable: NOT RUN with reason.
- Code review checks: every Pressable has an accessibility label and state; `keyExtractor` uses `String(task.id)`; no inline anonymous functions in `renderItem` that break memoization.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. All listed components exist and compile under strict TypeScript.
2. The Home screen layout matches the documented Figma structure and specification wireframe, using only native components.
3. Status selector is single-select with accessible labels/states and 48 dp targets.
4. Demo data exists ONLY in the clearly marked temporary dev file.
5. No SQLite code and no WebView/DOM/Tailwind code was introduced; earlier tests still pass.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: List any visual deviations from the Figma design with reasons.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 5 - Add/Edit Task Modal and Native Deadline Picker

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 5 OF 12: ADD/EDIT TASK MODAL AND NATIVE DEADLINE PICKER

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Build the single Add/Edit task modal with local draft state, inline validation, the status selector, and the native Android date picker (submission deadline management). The modal is still decoupled from the database: it reports valid input to its parent through a promise-returning callback.

## 3. Prerequisites and dependencies
- Phases 3 and 4 are complete; `HomeScreen` and `StatusSelector` exist.
- `@react-native-community/datetimepicker` is installed (Phase 2).

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md` (CL-02, CL-03, CL-04, CL-05, CL-07), specification sections A3 (FR-04 to FR-06, FR-08), B7, C4, C6, and the modal section of `docs/DESIGN_REFERENCE.md`.
- Read the installed `@react-native-community/datetimepicker` documentation/types for the exact `DateTimePickerAndroid` API and event types of the installed version.
- Re-read `StatusSelector`, `HomeScreen`, `validation.ts`, `dates.ts`.

## 5. Implementation requirements
1. `src/components/TaskFormModal.tsx` with props: `visible`, `mode: 'add' | 'edit'`, `initialValues?: TaskInput`, `onCancel()`, `onSubmit(input: TaskInput): Promise<SubmitResult>` where `SubmitResult` is `{ ok: true } | { ok: false; message: string }` (define the type in the component file or in `src/types`). The PARENT closes the modal after success; the modal never closes itself on submit.
2. Draft state is local (`title`, `submissionDate`, `status`, field errors, `isSubmitting`). Add mode starts with blank title, NO date, status `Not Done`. Edit mode is pre-filled from `initialValues`. The draft resets every time the modal opens (use a key or an effect on `visible`).
3. Title: single-line `TextInput`, no hard `maxLength` (CL-03), `returnKeyType="done"`, optional character counter; error text `Enter a task name (1–150 characters).` shown after a failed Save tap and after blur once touched.
4. Deadline: a pressable field showing `Select submission date` until set, then `formatDisplayDate(value)`; opens `DateTimePickerAndroid.open({ value, mode: 'date', onChange })` where `value` is the draft date (via `dateStringToPickerDate`) or today if unset. Only `event.type === 'set'` updates the draft (via `toDateString`); `dismissed` leaves it unchanged (FR-06, T05). Past and future dates are allowed. Error text `Select a valid submission date.`
5. Status: reuse `StatusSelector` (default `Not Done`; any status selectable; disabled while submitting).
6. Buttons: heading `Add New Task` / `Edit Task`; primary `Save Task` / `Save Changes`; `Cancel`; close `×` with accessible label. Save is disabled ONLY while submitting and shows `Saving…` (CL-02). On Save: run `validateTaskInput`; if invalid show inline errors and do not call `onSubmit`; otherwise call `onSubmit(normalizedInput)` guarded by a synchronous `useRef` in-flight flag so rapid taps cannot submit twice (FR-15). If `onSubmit` resolves `{ ok: false, message }`, keep the modal open, keep the draft, and show the message.
7. Keyboard and layout: modal content scrolls when needed (`ScrollView` with `keyboardShouldPersistTaps="handled"`), the focused field is not hidden by the keyboard, and the layout works with the Android edge-to-edge behavior of the installed SDK (check the SDK docs for `Modal` `statusBarTranslucent` and keyboard handling). Android Back (`onRequestClose`) behaves like Cancel and discards the draft.
8. Temporarily wire the modal into the preview flow in `App.tsx`/`HomeScreen` using the preview data: `Add New Task` opens add mode; `Edit` from the task menu opens edit mode; `onSubmit` returns `{ ok: true }` after updating preview state. Respect CL-07: the menu closes before the form opens; never two Modals at once. Remove nothing else.

## 6. Files to create or modify
- CREATE `src/components/TaskFormModal.tsx`.
- MODIFY `src/screens/HomeScreen.tsx`, `App.tsx` (temporary preview wiring), `IMPLEMENTATION_LOG.md`.
- Optionally ADD a small `src/utils` helper only if it is reused; avoid new abstractions.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Use the imperative Android picker API; do not render a web `input type="date"` equivalent or a custom calendar.
- Never build date strings with `toISOString`; use `toDateString` from `src/utils/dates.ts`.
- No database code in this phase. No navigation library. At most one RN `Modal` visible at a time (CL-07).
- All strings come from `src/constants/messages.ts`.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- Add: modal opens blank with `Not Done` selected; Save with an empty title or no date shows the exact inline errors and does not submit; choosing a date via the native picker shows `15 Dec 2026`-style text; cancelling the picker keeps the previous date; Save with valid values submits once even when tapped rapidly.
- Edit: modal opens pre-filled; Cancel/Back/× discards changes.
- A failed submit result keeps the modal open with the typed values intact.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`  |  `npm test`
- `npx expo export --platform android --output-dir <temporary directory>` then delete it.
- If an emulator/device is available: run the app and exercise the form manually.

## 10. Testing and verification requirements
- Type-check and all existing unit tests pass.
- Manual (emulator/device or NOT RUN): T03 (blank, whitespace, 151-character title rejected with message), T04 (missing date rejected; leap date `29 Feb 2028` accepted), T05 (picker cancel leaves draft unchanged), T13 (rapid Save taps submit once), keyboard does not hide the title field, Android Back closes the modal without saving, large font does not clip the form.
- Code review: `onSubmit` is called only with `validateTaskInput` output; draft resets on reopen; in-flight guard uses a ref (synchronous).

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. `TaskFormModal` supports add and edit with the specified labels, validation messages, native date picker, and status selection.
2. Picker cancel never changes the draft; invalid input never reaches `onSubmit`; double taps cannot double-submit.
3. Only one Modal is rendered at a time; Android Back works.
4. No database or network code was added; earlier tests still pass.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: Describe how the picker's `set` vs `dismissed` events are handled, citing the installed package version.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 6 - SQLite Initialization, Migrations and Task Repository

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 6 OF 12: SQLITE INITIALIZATION, MIGRATIONS AND TASK REPOSITORY

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Configure the persistent local database: SQLiteProvider with safe initialization, an idempotent versioned migration for the `tasks` table, a typed repository implementing all CRUD operations with bound parameters, an error boundary with Retry, and tests that exercise the real SQL.

## 3. Prerequisites and dependencies
- Phase 3 is complete (types, validation, tests).
- `expo-sqlite` is installed. Phases 4-5 may be complete but are not required.

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md` (CL-08, CL-09, CL-12) and specification sections B4, B4.1, B4.2, B5, B6, A6 (NFR-02, NFR-03, NFR-10).
- Read the `expo-sqlite` documentation for the INSTALLED SDK version: `SQLiteProvider` (props `databaseName`, `onInit`, `onError`, `useSuspense`), `useSQLiteContext`, `runAsync` (returns `changes` and `lastInsertRowId`), `getAllAsync`, `getFirstAsync`, `execAsync`, `withTransactionAsync` / exclusive transactions.
- Inspect `App.tsx` and `src/` to see what exists.

## 5. Implementation requirements
1. `src/database/migrations.ts`: export `DATABASE_NAME = 'tasktrack.db'`, `LATEST_SCHEMA_VERSION = 1`, and `migrateDbIfNeeded(db)`. Logic: read `PRAGMA user_version`; if greater than the latest version throw a clear error (never downgrade); if 0 create the `tasks` table EXACTLY as in specification B4 (CHECK constraints, AUTOINCREMENT, timestamps) and set `PRAGMA user_version = 1` inside a single transaction; running it again must change nothing. Structure the code (`if (version < 1) { ... }`) so future migrations can be appended. Enable WAL with `PRAGMA journal_mode = WAL` OUTSIDE the migration transaction. No `DROP`, no data reset, ever (CL-08).
2. `src/database/taskRepository.ts`: `createTaskRepository(db)` returning the `TaskRepository` interface from `src/types/task.ts`. Define the minimal structural type it needs (for example `Pick<SQLiteDatabase, 'getAllAsync' | 'getFirstAsync' | 'runAsync'>`) so tests can supply another engine. Static SQL constants exactly as in B4.2: `SELECT ... ORDER BY id ASC`; `INSERT`; full `UPDATE`; status-only `UPDATE`; `DELETE ... WHERE id = ?`. EVERY user value and id is a bound parameter; no string concatenation into SQL.
3. Repository semantics: validate with `validateTaskInput` / `isTaskStatus` before any write and throw a typed `TaskValidationError`; `create` returns `lastInsertRowId`; `update`, `updateStatus`, and `remove` throw a typed `TaskNotFoundError` when `changes === 0` (zero rows is NOT success); `getById` returns `null` when absent; row mapping converts snake_case to the camelCase `Task` and rejects rows with an unknown status by throwing; titles are stored trimmed. Define the error classes in `src/database/errors.ts` (small and typed).
4. `App.tsx`: wrap the app in `SafeAreaProvider`, then an error boundary, then `React.Suspense` (fallback: `Loading tasks…` with an ActivityIndicator), then `SQLiteProvider` (`databaseName={DATABASE_NAME}`, `onInit={migrateDbIfNeeded}`). Implement `src/components/AppErrorBoundary.tsx` (a small class component) that shows `ErrorState` with a Retry button; Retry increments a key to REMOUNT the provider so initialization is attempted again. A failed initialization must never reset or delete the database. Keep the Phase 4/5 preview behavior working until Phase 8 (the preview can still render inside the provider).
5. Tests. (1) Pure/unit tests that need no database: error classes, row mapping, status rejection. (2) SQL-behavior tests against a REAL SQLite engine on the desktop via a small TEST-ONLY adapter in `tests/helpers/` that implements the subset of the async API the repository and migration use (`execAsync`, `runAsync`, `getAllAsync`, `getFirstAsync`, `withTransactionAsync`). Choose the most reliable engine for the detected Node/OS (Node's built-in `node:sqlite` if the Node version supports it, otherwise `better-sqlite3` or `sql.js`), add it as a devDependency only, and use the `@jest-environment node` docblock. If no engine can be made to work within reasonable effort, record NOT RUN and rely on device tests - do NOT replace it with mocks and call it a database test.
6. The SQL tests must cover: fresh migration creates the table and `user_version` 1; running the migration twice keeps existing rows (T18); a newer `user_version` is rejected; CHECK constraints reject bad status, malformed date, and empty/over-long title at the SQL level; `getAll` returns ascending id; deleting a middle row then inserting never reuses its id (T09, database part); `changes === 0` leads to `TaskNotFoundError`; titles such as `O'Brien "x"`, `'); DROP TABLE tasks;--`, and Bangla text round-trip exactly (T14, database part).

## 6. Files to create or modify
- CREATE `src/database/migrations.ts`, `src/database/taskRepository.ts`, `src/database/errors.ts`, `src/components/AppErrorBoundary.tsx`.
- CREATE `tests/migrations.test.ts`, `tests/taskRepository.test.ts`, `tests/helpers/*` (test-only adapter).
- MODIFY `App.tsx`, `package.json` (devDependency for the test engine only), `IMPLEMENTATION_LOG.md`.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- SQLite via `expo-sqlite` only; never concatenate user input into SQL; `execAsync` is for static trusted SQL only.
- No call to `deleteDatabaseAsync`, no `DROP TABLE`, no `DELETE FROM tasks` without `WHERE id = ?` anywhere in `src` (verify with a text search).
- The test-engine devDependency must not be imported from anything under `src` and must not end up in the app bundle (verify with the Android export).
- Database lives in the default private app storage; request no storage permissions.
- No task content in logs.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- On first launch the database and schema are created silently; on later launches the existing database opens untouched. If initialization throws, an error screen with Retry appears (never a blank screen, never a data reset). The repository can create, read, update, update status, and delete tasks and reports missing rows explicitly.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`  |  `npm test`
- Install the test-engine devDependency chosen in the requirements (record the command).
- `npx expo export --platform android --output-dir <temporary directory>` then delete it (confirms the app bundle still builds and does not include the test engine).
- Text searches (grep/ripgrep or equivalent) for `deleteDatabaseAsync`, `DROP TABLE`, and `DELETE FROM` in `src`.
- If an emulator/device is available: launch the app and confirm that initialization completes without an error screen.

## 10. Testing and verification requirements
- All suites above pass; report counts. Clearly label the SQL tests as 'desktop SQLite engine - validates SQL logic, not Android persistence'.
- Static checks: no string-built SQL; no destructive statements; no `any` in repository signatures.
- Device check (initialization succeeds, app relaunch keeps the DB): PASS/FAIL if available, else NOT RUN with reason.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. Migration is idempotent, versioned with `PRAGMA user_version`, and refuses newer schemas.
2. Repository implements the full `TaskRepository` interface with bound parameters and explicit not-found/validation errors.
3. Initialization failure shows `ErrorState` with Retry via the error boundary; the database is never reset.
4. SQL tests pass against a real SQLite engine (or are honestly NOT RUN).
5. Static searches confirm no destructive database calls; existing tests and the Android export still pass.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: State which SQLite engine was used for the desktop tests and why.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 7 - Task Operations Layer and useTasks Hook

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 7 OF 12: TASK OPERATIONS LAYER AND USETASKS HOOK

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Implement the application controller that sits between the UI and the repository: loading, creating, editing, changing status, and deleting tasks with a single-flight guard, no optimistic updates, correct handling of 'committed but refresh failed', stale-load protection, derived counters, and thorough unit tests using a fake repository.

## 3. Prerequisites and dependencies
- Phase 6 is complete: repository, migration, and typed errors exist and pass their tests.
- Phase 3 utilities and `messages.ts` exist.

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md` (CL-09) and specification sections A3 (FR-07 to FR-15), A4 (BR-01 to BR-08), A5, B6 (all subsections), C6.
- Re-read `taskRepository.ts`, `errors.ts`, `validation.ts`, `taskLogic.ts`, `messages.ts`.

## 5. Implementation requirements
1. Keep the async orchestration in a plain, framework-free module `src/services/taskOperations.ts` (a factory such as `createTaskOperations(repository)`), so it can be tested in Jest without a React renderer. `src/hooks/useTasks.ts` is then a thin React hook over it (state, effects, memoization). Do not add a React testing library unless it installs cleanly with the current React version; prefer the plain-module approach.
2. Result type for every mutation: `{ status: 'ok' } | { status: 'invalid'; errors } | { status: 'failed'; message } | { status: 'not_found'; message } | { status: 'committed_refresh_failed'; message } | { status: 'busy' }` (names may differ; semantics may not).
3. Single-flight guard (CL-09): while any mutation is running every other mutation returns `busy` immediately WITHOUT touching the database. The guard is a synchronous variable/ref (not React state) so rapid taps before a re-render are rejected (FR-15, T13). Reads (initial load, refresh) are never blocked by the guard.
4. Mutation flow: validate (`validateTaskInput` / `isTaskStatus`) -> repository call -> on success reload all tasks from SQLite -> update state. No optimistic updates: visible state changes only after a confirmed write (BR-06). `updateStatus` to the status the task already has is a no-op that returns `ok` without a write (UC-02).
5. Failure semantics: a write error returns `failed` with `Could not save changes. Try again.` and leaves state untouched (T16). `TaskNotFoundError` returns `not_found` with `This task is no longer available.` and triggers a best-effort reload. If the write committed but the reload throws, return `committed_refresh_failed` with `Change saved, but the task list could not refresh.`, keep the previous list, set a `refreshError` flag, and NEVER replay the write: the retry action only reloads (T17).
6. Loading: `isLoading` is true only for the initial load or an explicit retry from the error state; later refreshes never blank the list. A failed initial load sets `loadError` (`Could not load tasks. Try again.`) with a `reload()` retry.
7. Stale-load protection: use a monotonically increasing request id so an older, slower load can never overwrite newer state. Ignore state updates after unmount.
8. Hook output: `tasks`, `counts` (derived with `countByStatus`, `useMemo`), `isLoading`, `loadError`, `refreshError`, `isMutating`, `reload`, `retryRefresh`, `createTask`, `updateTask`, `setTaskStatus`, `deleteTask`. Callbacks are stable (`useCallback`) so memoized cards do not re-render needlessly. Counters and numbers derive from the same `tasks` array.
9. Unit tests with an in-memory fake repository whose methods can be made to fail on demand (details below).

## 6. Files to create or modify
- CREATE `src/services/taskOperations.ts`, `src/hooks/useTasks.ts`.
- CREATE `tests/taskOperations.test.ts` (and a small fake-repository helper under `tests/helpers/`).
- MODIFY `IMPLEMENTATION_LOG.md`. Do not rewire the UI yet (Phase 8).

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Do not duplicate task state in any other storage (no AsyncStorage, no caches).
- No UI imports in the service module; no database engine imports (it talks only to `TaskRepository`).
- Do not log task content or errors that contain it.
- Keep it small: no state libraries, no event emitters, no reducers beyond what the hook needs.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- No visible UI change yet. The hook provides everything Home and the modal need, with deterministic result values and no way to double-submit or to claim a false success.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`  |  `npm test`
- `npx expo export --platform android --output-dir <temporary directory>` then delete it.

## 10. Testing and verification requirements
- Service tests (fake repository): create/update/status/delete success reloads and returns `ok`; no-op status makes zero repository write calls; invalid input returns `invalid` with zero repository calls.
- Concurrency: two calls started without awaiting - the second returns `busy` and the repository write runs once (T13).
- T16: write failure returns `failed`, list unchanged, no reload attempted as success.
- T17: write succeeds and reload fails -> `committed_refresh_failed`; `retryRefresh` reloads only; the repository `create` call count remains 1.
- `not_found`: update/delete of a missing id returns `not_found` and a reload is attempted.
- Stale load: an older delayed load that resolves after a newer one does not overwrite newer data.
- Counters sum to the list length after every operation sequence.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. Every behavior in the requirements is implemented and covered by passing tests.
2. Mutations are strictly serialized; reads are not blocked; no optimistic updates.
3. A committed write followed by a failed refresh is reported distinctly and never replayed.
4. The hook is thin, typed, and stable; strict TypeScript compiles with no errors; the Android export still succeeds.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: Document the exact result type and the messages mapping in the report so Phase 8 can wire it without guessing.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 8 - UI, Controller and SQLite Integration (Full CRUD Flows)

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 8 OF 12: UI, CONTROLLER AND SQLITE INTEGRATION (FULL CRUD FLOWS)

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Connect the native UI to the real hook and database so that the complete Add, View, Edit, Change-status, Delete, numbering, counter, and deadline workflows work against SQLite. Remove all temporary preview data.

## 3. Prerequisites and dependencies
- Phases 4, 5, 6, and 7 are complete and their tests pass.

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md` (all CL items), specification sections A3, A5, B6, C2, C3, C4, C6, and the phase report summaries in the log.
- Read `HomeScreen`, `TaskFormModal`, `TaskMenu`, `TaskCard`, `useTasks`, `taskOperations`, `App.tsx`, and `src/dev/previewTasks.ts`.

## 5. Implementation requirements
1. Create the container layer (for example in `HomeScreen` or a small `HomeContainer`): `useSQLiteContext()` -> `useMemo(() => createTaskRepository(db), [db])` -> `useTasks(repository)`. Pass data and callbacks into the presentational components.
2. Overlay state (CL-07): one state value such as `none | { menu: Task } | { form: 'add' } | { form: 'edit', task }` so only one Modal renders. Selecting Edit in the menu switches to the edit form; Android Back and `onRequestClose` dismiss the active overlay.
3. Add flow: `Add New Task` opens the blank form -> `createTask`. `ok` closes the form. `committed_refresh_failed` closes the form and shows the refresh-error banner with Retry (refresh only). `failed`/`invalid` keep the form open with the draft and message (T16).
4. Edit flow: Edit -> form pre-filled from the task -> `updateTask(id, input)` (same id; title/date/status updated; list order unchanged). `not_found` closes the form, shows `This task is no longer available.`, and the list refreshes.
5. Status flow: tapping a status calls `setTaskStatus(id, status)`; same status is a no-op; failure shows an inline error and leaves the previous selection (no optimistic UI).
6. Delete flow: Delete from the menu -> native `Alert.alert('Delete task?', 'Delete “<title>”? This cannot be undone.', [Cancel, Delete(destructive)])` -> `deleteTask(id)`. Cancel changes nothing. Only that id is removed.
7. Display: counters and numbers derive from `tasks`; the header count uses `taskCountLabel`; numbers renumber automatically after a delete; new tasks appear last; IDs are never reused.
8. States: initial `Loading tasks…`; empty state on a fresh database with NO demo records; `Could not load tasks. Try again.` with Retry; a dismissible inline banner for write/refresh errors (simple `Text`/`Pressable`, no toast library).
9. While `isMutating`, disable the write controls (status selectors, menu triggers, Add button, form Save); the list remains scrollable (FR-15, B6).
10. Remove ALL temporary preview data: delete `src/dev/previewTasks.ts` and the `__DEV__` preview switch in `App.tsx`. Search the whole `src` for leftover sample titles or fixtures.

## 6. Files to create or modify
- MODIFY `src/screens/HomeScreen.tsx` (container wiring), `App.tsx`, `src/components/*` only where props must change, `IMPLEMENTATION_LOG.md`.
- DELETE `src/dev/previewTasks.ts` (temporary file created in Phase 4) and the preview wiring.
- Optional small CREATE: an `ErrorBanner` component if `ErrorState` cannot serve as the banner.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Preserve Phase 4-7 behavior and tests; adjust code only where integration requires it.
- No new libraries. No navigation. No additional features (no filters, search, sorting, reminders).
- All writes go through `useTasks` -> repository. Components never see SQL or the database object.
- No demo data, no hard-coded tasks, and no `console.log` of task content in production code.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- A fresh install shows the empty state with counters 0/0/0. Add creates tasks numbered 01, 02, 03 in creation order. Status taps persist and update the counters. Edit changes the same row. Delete asks for confirmation, removes only that task, and renumbers the rest. After closing and reopening the app the saved tasks are still there.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`  |  `npm test`  |  `npx expo-doctor`
- `npx expo export --platform android --output-dir <temporary directory>` then delete it.
- Text searches in `src` for: `previewTasks`, `__DEV__` preview switches, `fetch(`, `XMLHttpRequest`, `WebView`, `localStorage`, `console.log`.
- If an emulator/device is available: run the app (development build or an Expo Go that supports the installed SDK) and execute the manual flows.

## 10. Testing and verification requirements
- Automated: typecheck and the whole Jest suite pass.
- Manual on emulator/device (else NOT RUN with reason): T01, T02, T06, T07 (all six transitions), T08, T09, T10, T13, T14, and a force-close/reopen persistence check (T11 partial).
- Static: the searches above return no forbidden matches.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. All CRUD flows are wired to SQLite through the hook and work as specified (verified on a device/emulator or explicitly marked NOT RUN).
2. No demo/preview data or temporary files remain.
3. Error, empty, loading, delete-confirmation, and refresh-retry states match specification C6 copy.
4. Write controls are disabled during mutations; only one Modal is ever shown.
5. Typecheck, unit tests, and the Android export pass.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: Attach a short flow-by-flow table: flow -> verified how (device/emulator/unit test/NOT RUN).

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 9 - Hardening: Errors, Accessibility, Responsiveness, Offline and Privacy Audit

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 9 OF 12: HARDENING: ERRORS, ACCESSIBILITY, RESPONSIVENESS, OFFLINE AND PRIVACY AUDIT

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Harden the working app: error handling and edge cases, accessibility, responsive/safe-area/keyboard behavior on the installed Android SDK, a code-level offline and privacy audit, and a performance check with 1,000 test tasks - without adding any features.

## 3. Prerequisites and dependencies
- Phase 8 is complete and the app works end to end.

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md`, specification sections A6 (NFR-01 to NFR-10), B8, C5, C6, D4 (T12, T15, T19, T20).
- Review the full `src` tree, `app.json`, and `package.json` with fresh eyes.

## 5. Implementation requirements
1. Error handling: review every code path that calls the repository; confirm no failure produces a false success, deleted data, or a dead UI. Confirm initialization failure, read failure, write failure, committed-write/refresh-failure, and missing-record paths each show the specified copy and a recovery action. Fix gaps with minimal edits.
2. Accessibility: every interactive element has an accessibility label, role, and (where applicable) `selected` / `disabled` state; labels carry task context; touch targets are at least 48 x 48 dp; contrast of the specified token pairs is sufficient (compute the contrast ratios and record them); status is never conveyed by color alone; text scales with system font size without clipping.
3. Layout: verify safe-area handling at the top and bottom, the Add button above the system navigation area, the modal with the on-screen keyboard open, small screens, and large font / display size. Follow the installed SDK's Android edge-to-edge guidance and note anything that required adjustment. Android Back closes overlays first.
4. Time zones (T15): re-run the date unit tests under several `TZ` values; if a device/emulator is available, change the device time zone (including Asia/Dhaka) and confirm stored deadlines display the same calendar day.
5. Offline and privacy audit (NFR-01, NFR-03, NFR-08, NFR-09): search `src` and config for `fetch(`, `XMLHttpRequest`, `WebSocket`, `http://`, `https://`, remote fonts/images, analytics, `console.log`; list the Android permissions in the resolved config (and in the generated manifest if prebuild output exists). Record whether `INTERNET` is present (it is commonly added by default for development) and report it; do NOT remove it unless the owner approves.
6. Performance (T20, NFR-05/06): FlatList review (memoized card, stable callbacks, `keyExtractor`, no per-item heavy work). If an emulator/device is available, test with 1,000 generated tasks using TEMPORARY dev-only code and a DISPOSABLE install (never the owner's real data): seed, scroll, edit, delete, record timings, then REMOVE the temporary code, and uninstall/clear the app data. Verify removal with a text search and a diff. If no device is available, mark NOT RUN.
7. Dependency hygiene: remove unused dependencies and files; keep `npx expo install --check` and `npx expo-doctor` clean.
8. Do NOT add features, animations, dark mode, or new libraries.

## 6. Files to create or modify
- MODIFY only the files needed to fix the findings of this audit; list each change with its reason.
- MODIFY `IMPLEMENTATION_LOG.md`; optionally CREATE `docs/AUDIT_NOTES.md` summarizing the findings (a11y table, contrast ratios, permissions list, performance numbers or NOT RUN).

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Temporary performance/seed code must never remain in the repository or in any APK.
- Never seed or wipe data on a device that holds real tasks; use an emulator or a disposable install.
- Do not weaken validation, constraints, or error messages while fixing issues.
- Preserve all earlier functionality and tests.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- The app remains functionally identical, but is more robust: readable errors with recovery paths, accessible controls, correct layout with keyboard and large fonts, and no network dependencies in code.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`  |  `npm test`  |  `npx expo install --check`  |  `npx expo-doctor`
- `npx expo config --type public` (permissions and config review)
- Text searches listed above.
- If a device/emulator is available: `adb shell settings put system font_scale 1.6` (and reset to `1.0` afterwards) and `adb shell wm size`/`wm density` to emulate small displays (reset afterwards).

## 10. Testing and verification requirements
- T15 (unit-level under multiple `TZ` values; device-level if available), T19 (small display, large font, keyboard, Back), T20 (1,000 tasks; timings or NOT RUN), T16/T17 re-confirmed from the unit suite.
- Static audits: no network calls, no stray logging, no unused dependencies, permissions list recorded.
- Confirm temporary seed code is gone (text search plus diff).

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. All error paths show specified copy and a recovery action; no false success is possible.
2. Accessibility checklist passes (labels, states, 48 dp, contrast ratios recorded, scaling).
3. Offline/privacy audit shows no network code and a documented permission list.
4. Performance results are recorded (or NOT RUN with reason) and no temporary code remains.
5. Typecheck, unit tests, doctor, and install-check are clean.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: Include the contrast-ratio table and the permissions list in the report.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 10 - Full Test Execution and Bug Fixing

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 10 OF 12: FULL TEST EXECUTION AND BUG FIXING

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Execute the complete test matrix from the specification (T01-T21) plus all automated suites, record honest PASS / FAIL / NOT RUN results with evidence in `docs/TEST_REPORT.md`, fix every defect at its root cause, and re-test.

## 3. Prerequisites and dependencies
- Phase 9 is complete.
- For device tests: an Android emulator or a physical device reachable through `adb` (see `IMPLEMENTATION_LOG.md`). Without one, device tests are NOT RUN and an owner checklist is produced instead.

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read specification section D4 (the full matrix and the rules for recording results) and A3/A4 for expected behavior.
- Read the existing test files and the previous test notes in `IMPLEMENTATION_LOG.md`.

## 5. Implementation requirements
1. Run all automated checks: `npm run typecheck`, the entire Jest suite (including the time-zone runs), `npx expo-doctor`, `npx expo install --check`, and the Android export.
2. Create `docs/TEST_REPORT.md` with: environment (OS, Node, SDK versions, device/emulator model and Android version or 'none'), a table for T01-T21 plus unit/integration suites with columns ID | description | method (unit / desktop-SQLite / emulator / device) | PASS/FAIL/NOT RUN | evidence or reason, and a defects section.
3. Execute T01-T20 on a development run of the app when an emulator/device is available, following the exact steps and expected results in D4. T11 (force-close/reopen; reboot), T12 (airplane mode, Metro disconnected) and T21 (APK install and release cold launch) require the standalone release build: mark them 'PENDING PHASE 11' unless a release build already exists.
4. A test is PASS only when you observed the expected result by running it. Reading code is never evidence of PASS. For manual tests you cannot execute, mark NOT RUN and write step-by-step instructions in an 'Owner checklist' section at the end of the report.
5. For every FAIL: find the root cause, make the smallest correct fix, add a regression test when it is feasible as a unit test, re-run the failed test and the neighbors it could affect, and record the defect (symptom, cause, fix, retest evidence).
6. Do not change the specification's expected results to make a test pass. If you believe the specification is wrong, report it and wait for the owner.

## 6. Files to create or modify
- CREATE `docs/TEST_REPORT.md`.
- MODIFY source/test files strictly as needed for defect fixes; MODIFY `IMPLEMENTATION_LOG.md`.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- No new features and no refactoring beyond what a fix requires.
- Use only disposable test data on an emulator or disposable install; remove temporary test code afterwards (verify with a text search).
- Never fabricate or round up results.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- The application behaves exactly as the specification's acceptance criteria describe; every deviation is recorded as a defect and fixed or explicitly reported.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`  |  `npm test`  |  `npx expo-doctor`  |  `npx expo install --check`
- `npx expo export --platform android --output-dir <temporary directory>` then delete it.
- Device/emulator commands as needed: `adb devices`, `adb logcat` (for crash evidence; do not paste task content), `adb shell am force-stop com.tasktrack.app`, `adb shell pm clear com.tasktrack.app` (disposable installs only).

## 10. Testing and verification requirements
- The full matrix T01-T21 as described above, plus unit and desktop-SQLite suites.
- Regression run of everything after the last fix.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. `docs/TEST_REPORT.md` exists and every test has an honest status with evidence or reason.
2. There are zero open FAIL results among the tests that were run; each fixed defect is documented with a retest.
3. Tests that need the release APK are clearly marked PENDING PHASE 11; tests that need unavailable hardware are NOT RUN with an owner checklist.
4. Automated checks are green in the final regression run.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: End the report with the test-status totals (PASS / FAIL / NOT RUN / PENDING).

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 11 - Android Configuration and Standalone APK Generation

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 11 OF 12: ANDROID CONFIGURATION AND STANDALONE APK GENERATION

OWNER AUTHORIZATION FOR EAS CLOUD BUILD: NO   <- the owner changes this to YES before pasting if an EAS cloud build may be started

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Finalize the Android configuration and produce a standalone, installable release APK (not Expo Go, not a development client), then verify that the installed APK launches and works offline. If the build cannot be performed, deliver exact reproducible instructions and a precise blocker report instead of an invented result.

## 3. Prerequisites and dependencies
- Phase 10 is complete with no open failures.
- For a local build: JDK and the Android SDK are available (see Phase 1 facts). For an EAS cloud build: an Expo account, a logged-in `eas-cli`, and the owner's authorization below.

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read `IMPLEMENTATION_LOG.md` (CL-10, CL-11), specification sections D3, D5, B8, A2, `app.json`, `package.json`, and any existing `eas.json`.
- Run `npx eas-cli@latest whoami` ONLY to see whether you are logged in; never attempt to log in with credentials, create accounts, or handle secrets.
- Check whether an Android emulator/device is reachable (`adb devices`).

## 5. Implementation requirements
1. Finalize `app.json` (merge, do not overwrite): name, slug, version `1.0.0`, `android.versionCode` 1, `android.package` `com.tasktrack.app` (flag it: confirm uniqueness before any public distribution), portrait, light UI style, `android.allowBackup: false`, and no remote-update configuration. Confirm the icon and the Android adaptive-icon assets exist locally and are referenced correctly (template placeholders are acceptable; report that branding is placeholder).
2. `eas.json`: generate it with `npx eas-cli@latest build:configure` when allowed (this may need login), otherwise write it by hand. It must contain a `preview` profile with `distribution: internal`, `developmentClient: false`, and `android.buildType: apk`, and a `production` profile with `app-bundle`. Keep any fields the current CLI adds (for example `cli.appVersionSource`).
3. Pre-build verification: `npm run typecheck`, `npm test`, `npx expo install --check`, `npx expo-doctor`, `npx expo config --type public`. Optionally run `npx expo prebuild --platform android` to inspect the generated `AndroidManifest.xml` for `allowBackup="false"` and the permission list. Treat the generated `android/` directory as a disposable build artifact: do not hand-edit it, and keep it out of version control unless the owner asks.
4. Build path A - EAS cloud build: run `npx eas-cli@latest build --platform android --profile preview` ONLY if the authorization line above says YES and `whoami` succeeds. If the line says NO or you are not logged in, STOP this path and give the owner the exact commands (login, configure, build) and the expected download step - do not start a build that could consume the owner's quota.
5. Build path B - local release build: if the JDK and Android SDK are available, run `npx expo prebuild --platform android`, then build the release APK with Gradle from the `android` directory (`gradlew assembleRelease`, or `gradlew.bat assembleRelease` on Windows). Output is normally `android/app/build/outputs/apk/release/app-release.apk`. Note that the default Expo-generated release signing is for personal sideloading, not Play Store distribution; never commit a keystore or passwords.
6. Place the final APK outside source control, for example `releases/TaskTrack-1.0.0.apk` at the workspace root (add `releases/` to `.gitignore`), and record its size and SHA-256 checksum in the log.
7. If an emulator/device is available, install the APK (`adb install -r <apk>`), then verify offline operation WITHOUT any dev server: confirm no Metro/Expo process is running, disable networking (`adb shell svc wifi disable` and `adb shell svc data disable`, or airplane mode), cold-launch the app, and run tests T11, T12, T14 (quick), T21 and the core add/edit/status/delete flow; re-enable networking afterwards. Update `docs/TEST_REPORT.md` with the results.
8. If neither build path is possible, create `docs/APK_BUILD_INSTRUCTIONS.md` with exact reproducible commands, prerequisites, and the precise blocker; mark T11/T12/T21 as NOT RUN.

## 6. Files to create or modify
- MODIFY `app.json`; CREATE or MODIFY `eas.json`; MODIFY `.gitignore`; MODIFY `docs/TEST_REPORT.md` and `IMPLEMENTATION_LOG.md`.
- CREATE `releases/TaskTrack-1.0.0.apk` (if built) and, when needed, `docs/APK_BUILD_INSTRUCTIONS.md`.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Standalone release APK only. Expo Go and development builds are NOT acceptable substitutes for the offline test.
- No paid build, publish, or store submission without the owner's explicit authorization.
- Never store credentials, tokens, keystores, or passwords in the repository, logs, or reports.
- Do not change application behavior or features in this phase; only configuration and build artifacts.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- The installed APK opens without Metro or the internet, shows the saved tasks, and supports add, edit, status change, and delete entirely offline; data survives force-close and device restart.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npx tsc --noEmit`  |  `npm test`  |  `npx expo install --check`  |  `npx expo-doctor`  |  `npx expo config --type public`
- Path A (only when authorized and logged in): `npx eas-cli@latest build:configure`, `npx eas-cli@latest build --platform android --profile preview`
- Path B (local): `npx expo prebuild --platform android`, then the Gradle `assembleRelease` task
- Device verification: `adb install -r <apk>`, `adb shell monkey -p com.tasktrack.app 1` (launch), `adb shell am force-stop com.tasktrack.app`

## 10. Testing and verification requirements
- T21: APK installs and cold-launches in release mode without a dev server or internet.
- T12: airplane mode, installed APK, Metro stopped: launch, add, edit, status update, delete, and persistence all work.
- T11: force-close/reopen (and device reboot if feasible) preserves all tasks.
- Manifest inspection: `allowBackup` false and the permission list recorded (including whether `INTERNET` is present).
- Each test: PASS / FAIL / NOT RUN with reason; never infer success from a successful build alone.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. `app.json` and `eas.json` are valid and consistent with the specification.
2. A release APK exists with recorded size and checksum, OR an exact blocker report plus reproducible build instructions exist - never a claimed build that was not executed.
3. If a device was available, T11, T12, and T21 have honest results recorded in `docs/TEST_REPORT.md`.
4. No secrets, keystores, or build artifacts were committed; the Figma source is unchanged.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: State which build path was used (A, B, or none) and why.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````


## Prompt 12 - Final Verification, Documentation and Delivery Report

````text
You are an expert React Native, Expo, TypeScript and SQLite engineer working as an autonomous coding agent inside the owner's VS Code workspace. Make REAL changes in the workspace and run REAL commands. Do not merely show code snippets or give explanations.

# TASKTRACK - PHASE 12 OF 12: FINAL VERIFICATION, DOCUMENTATION AND DELIVERY REPORT

## 1. Role and context
TaskTrack is a minimal, single-user, fully offline Android task manager for tracking assignments, reports and other submission-based tasks. The final product is a standalone installable APK built with React Native + Expo + TypeScript (strict) + expo-sqlite.

Key product facts (the specification file is the source of truth):
- One Home screen plus one Add/Edit modal. Home shows: title and subtitle, three NON-interactive status counters (Not Done / Done / Uploaded), a "My Tasks" header with task count, a scrolling list of numbered task cards, and an "Add New Task" button.
- A task has: title (trimmed, 1-150 characters), a REQUIRED last submission date (stored as `YYYY-MM-DD` local calendar date, displayed as `DD MMM YYYY`, e.g. `15 Dec 2026`), and a status that is exactly one of `Not Done` | `Done` | `Uploaded` (default `Not Done`; every transition is allowed; statuses never change automatically).
- Display numbers (01, 02, 03 ... 100) are DERIVED from list position (ordered by ascending SQLite id). They are never stored and never used to identify a row. Deleting a task closes the gap; SQLite ids are never reused (AUTOINCREMENT).
- Database file `tasktrack.db`; one table `tasks(id, title, submission_date, status, created_at, updated_at)`; schema versioned with `PRAGMA user_version`; parameterized SQL only.
- Out of scope - do NOT build: authentication, accounts, cloud sync, external APIs or backends, attachments, real uploads, notifications, reminders, categories, priorities, subtasks, recurrence, search, filters, sorting controls, analytics, extra screens, navigation libraries, state-management libraries, ORMs, backup/export UI, dark mode.

Workspace conventions:
- Specification: `TaskTrack_Development_Specification.md` (expected under `docs/`; search the workspace). If it cannot be found, STOP and report the blocker.
- The original Figma Make export (React + Vite + TypeScript) is a READ-ONLY design reference and must remain unmodified.
- The native app lives in the directory recorded in `IMPLEMENTATION_LOG.md` (default: `mobile/`). All paths below that start with `src/`, `tests/`, `App.tsx`, `app.json`, `eas.json` are relative to that native app directory.
- `IMPLEMENTATION_LOG.md` (workspace root) is the progress ledger shared between phases. `docs/` holds `DESIGN_REFERENCE.md`, `TEST_REPORT.md` and other documents.
- Phases are executed one at a time by separate agent sessions. Assume earlier phases are complete, but VERIFY that by inspecting the workspace and the log before you rely on them.
- Use commands appropriate for the operating system and shell recorded in `IMPLEMENTATION_LOG.md` (the examples below use generic npm/npx syntax).

## 2. Phase objective
Verify the finished project against the full specification, remove every temporary artifact, write the README, run a final regression, and deliver an honest handover report. This phase finds problems; fix only genuine defects with minimal changes and re-test them.

## 3. Prerequisites and dependencies
- Phases 1-11 are complete (with any blockers documented in `IMPLEMENTATION_LOG.md`).

If any prerequisite is not actually satisfied, STOP and report it instead of improvising.

## 4. Inspect the existing workspace first
Before changing anything, read `IMPLEMENTATION_LOG.md` and the specification, then:
- Read the entire specification again, especially A3 (FR-01 to FR-15), A4 (BR-01 to BR-08), A6 (NFR-01 to NFR-10), D4, D5.
- Read `IMPLEMENTATION_LOG.md`, `docs/TEST_REPORT.md`, `docs/DESIGN_REFERENCE.md`, and the full source tree.

## 5. Implementation requirements
1. Create `README.md` in the native app directory covering: what TaskTrack is; the technology stack with the actual installed versions; workspace structure (including that the Figma Make source is an untouched design reference); prerequisites; install and run instructions; running tests; how offline data storage works (private SQLite database, no network, `allowBackup` false, data lost on uninstall/clear-data, no backup/export); APK build instructions (EAS and local) with the authorization/login caveats; the schema-migration approach; known limitations (the out-of-scope list, placeholder icon, no backup, not yet distributed publicly, package id to confirm).
2. Create `docs/REQUIREMENTS_TRACEABILITY.md`: a table mapping FR-01...FR-15, BR-01...BR-08, NFR-01...NFR-10, and the definition-of-done items in D5 to the implementing file(s) and to the test or evidence (with PASS / FAIL / NOT RUN taken from `docs/TEST_REPORT.md`). Do not mark anything verified that was not.
3. Clean-up audit with text searches and a diff review: no temporary dev files or seed code, no sample/demo data, no unused dependencies or files, no `console.log` of task content, no `fetch`/network code, no `WebView`, no forbidden packages (`firebase`, `@supabase`, `axios`, `react-native-webview`, ORMs), no `deleteDatabaseAsync`/`DROP TABLE`.
4. Verify the Figma source is still byte-identical to `docs/FIGMA_SOURCE_MANIFEST.txt`.
5. Final regression: `npm run typecheck`, full Jest suite (with the time-zone runs), `npx expo install --check`, `npx expo-doctor`, and an Android export. If feasible, verify reproducibility with a clean install of dependencies from the lockfile (for example `npm ci` in a temporary copy or after removing `node_modules`) and report the result.
6. Final statuses: update `docs/TEST_REPORT.md` totals. Clearly list everything that remains NOT RUN or PENDING and what the owner must do to complete it (for example: run the owner checklist on a physical device, authorize the EAS build, confirm the package id).
7. Write the final delivery report in the format required by specification D5: changed files, design decisions and deviations, commands executed, pass/fail/not-run tests, known issues, and exact next steps.

## 6. Files to create or modify
- CREATE `README.md` (native app directory) and `docs/REQUIREMENTS_TRACEABILITY.md`.
- MODIFY `docs/TEST_REPORT.md`, `IMPLEMENTATION_LOG.md`; minimal source fixes only if a genuine defect is found.

## 7. Technical constraints and standing rules
Phase-specific constraints:
- Documentation must match reality: do not describe features, versions, build outputs, or test results that you did not verify.
- No new features; no refactors; no dependency upgrades unless needed to fix a real defect.
- Do not publish, upload, or submit the app anywhere.

Standing rules (apply to every phase):
1. Read and understand existing files before changing them; follow the attached project documentation (the specification) and the decisions recorded in `IMPLEMENTATION_LOG.md`.
2. Preserve everything completed in earlier phases. Do not rewrite working code unnecessarily; make targeted edits. Re-run existing checks so you can prove nothing regressed.
3. Preserve the original Figma Make source exactly as it is (no edits, moves, deletions, formatting changes, or dependency installs inside it). It is a design reference only; never import from it.
4. Recreate the UI with native React Native components (View, Text, Pressable, TextInput, FlatList, Modal, Alert, StyleSheet). Do NOT use WebView, react-dom, DOM APIs, CSS/Tailwind classes, Vite imports, `window`, `document`, or `localStorage`.
5. SQLite (`expo-sqlite`) is the only persistent store for task data. Do not introduce any backend server, REST API, AsyncStorage/MMKV for tasks, or ORM.
6. Do not use Firebase, Supabase, or any external API, analytics, ads, remote fonts, or remote assets. Make no network requests (`fetch`, XHR, sockets) from application code. Do not add authentication.
7. Do not add features that are out of scope or that the specification does not request. Keep the solution simple; do not over-engineer this small personal app.
8. The installed application must work completely offline (airplane mode, no Metro/dev server).
9. Write clean, maintainable, strongly typed TypeScript (strict mode). No `any` unless unavoidable and commented; no `@ts-ignore`/`@ts-expect-error` without a one-line justification; no dead code, commented-out code, or leftover debug logging. Never log task titles or other task content.
10. Avoid deprecated APIs and incompatible dependencies. Install Expo-managed packages with `npx expo install`, and consult the documentation for the Expo SDK version actually installed in the project (versions change; the specification deliberately does not pin them). Never use `--force` or `--legacy-peer-deps` without stating the conflict and asking the owner.
11. Run the relevant checks and tests, read their real output, and fix the errors you find. NEVER report a test, type-check, bundle, or build as successful unless you actually executed it in this session. If something could not be run, mark it NOT RUN with the reason.
12. Clearly report any blocker (missing tool, missing credentials, missing device/emulator, spec conflict). Do not invent results, silently skip steps, or work around a blocker by changing the product scope.
13. Be non-destructive: do not delete or overwrite unrelated files, do not run `git reset --hard`/`git clean`/force operations, do not commit or push unless the owner asked, and never store secrets, tokens, or keystores in the repository.
14. Do not proceed to the next phase. Stop when this phase's acceptance criteria are met (or report precisely why they are not). The owner will start the next phase.

## 8. Expected application behavior after this phase
- The repository contains a clean, documented, offline-capable TaskTrack application whose status against every requirement is transparent.

## 9. Commands to execute
Run what applies, adapted to the detected OS and shell:
- `npm run typecheck`  |  `npm test`  |  `npx expo install --check`  |  `npx expo-doctor`
- `npx expo export --platform android --output-dir <temporary directory>` then delete it.
- Text searches for the forbidden patterns listed above; checksum verification for the Figma manifest.

## 10. Testing and verification requirements
- Final regression of all automated checks (real output).
- Re-verification of any fix made in this phase, plus its neighbors.
- Manifest comparison for the Figma source.

Execute these checks yourself and fix what fails. Report only real results (PASS / FAIL / NOT RUN with reason).

## 11. Acceptance criteria (all must be met before this phase is complete)
1. `README.md` and `docs/REQUIREMENTS_TRACEABILITY.md` exist and are accurate.
2. The clean-up audit finds no temporary code, demo data, network code, or forbidden dependencies.
3. The Figma source is unchanged.
4. Final regression is green, and all remaining NOT RUN/PENDING items are listed with owner actions.
5. The final delivery report follows specification D5 and contains no unverified claims.

## 12. Expected completion report
When finished, reply with a report containing:
1. Phase status: COMPLETE | PARTIAL | BLOCKED (one line explaining why).
2. Summary of the work performed.
3. Files created / modified / deleted (full relative paths).
4. Commands executed with their REAL outcomes (exit status and key output). List only commands you actually ran.
5. Test results as a table: test or check | PASS / FAIL / NOT RUN | evidence or reason.
6. Acceptance-criteria checklist: every criterion marked met or not met, with evidence.
7. Deviations from the specification or from this prompt, with reasons.
8. Blockers, risks, and known issues.
9. Whether the next phase may begin (yes/no) and anything the owner must do first.

Additional for this phase: Finish with a one-paragraph plain-language statement of what is verified, what is not, and what the owner should do next.

Also append a condensed entry for this phase (status, key decisions, commands, open issues) to `IMPLEMENTATION_LOG.md`. Then STOP - do not begin the next phase.
````
