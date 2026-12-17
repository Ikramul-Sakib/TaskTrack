# TaskTrack — Complete Development Specification

**Document:** Software Requirements Specification (SRS), System Design Document (SDD), UI/UX Design Plan, and Coding Agent Implementation Guide  
**Version:** 1.0 | **Target:** Android | **Delivery:** Standalone installable APK  
**Audience:** VS Code AI coding agent and project developer

## 0. Instructions to the coding agent

Build the application described in this document, not merely a mock-up. Treat the MUST requirements and acceptance criteria as the source of truth. Inspect the existing workspace and Figma Make React/Vite source before changing files. Preserve the Figma source; implement native Android code in a separate directory if the workspace currently contains a web project. If an Expo project already exists, reuse it and its compatible dependencies rather than scaffolding over it. If the Figma source is unavailable, implement the wireframes and design tokens in this document and report that limitation. Do not add features outside the scope without the owner's approval.

Use React Native, Expo, TypeScript and expo-sqlite. Recreate the supplied design natively; do not embed the Vite site in a WebView. Build all CRUD operations and persistence, handle errors, run available checks, and document results. Do not claim a build or device test succeeded unless actually executed. Avoid destructive edits to unrelated files.

# Part A — Software Requirements Specification (SRS)

## A1. Purpose and scope

TaskTrack is a minimal, single-user Android task manager designed for tracking assignments, reports, projects and other submission-based tasks. A user can create a task, select its final submission date, update its completion/submission status, edit it, and delete it. All task data is stored locally in SQLite. The installed application must support its complete core workflow without internet, user accounts or any external server.

### A1.1 In scope

- One Home screen showing all tasks and status counts.
- Sequential display numbering (01, 02, 03, ...; 100 and above are displayed normally).
- Task title and required last submission date.
- Exactly three mutually exclusive statuses: Not Done, Done, Uploaded.
- Add/edit task modal, Android native date picker, status selection, deletion confirmation.
- Local SQLite persistence, automatic save when a mutation succeeds, and correct refresh after changes.
- Empty, loading, validation and database-error states.
- Standalone Android APK and setup/build documentation.

### A1.2 Out of scope

Authentication, accounts, cloud sync, external APIs, file attachments, actual upload/submission, notifications, reminders, categories, priorities, subtasks, recurring tasks, search, filters, sorting controls, analytics, multiple pages, ads, paid features, and database export/backup UI. Do not implement these for v1. The three counters are informational, not filter buttons. Uploaded is a manually recorded status only.

## A2. Users and operating environment

Single device owner; no roles or admin portal. Android phone, portrait-first and usable on common mobile screen sizes. Use the Android versions supported by the selected stable Expo SDK; do not promise a specific minimum version until checked against the selected SDK. UI language: English. Date display: `DD MMM YYYY` (e.g., `15 Dec 2026`); date storage: `YYYY-MM-DD` local calendar date. No times or time zones are required for deadlines. Build-time tooling may need internet; normal installed app operation must not.

## A3. Functional requirements

| ID | Requirement | Acceptance criterion |
|---|---|---|
| FR-01 | Initialize database | First launch creates schema safely; subsequent launches never erase existing tasks. |
| FR-02 | View tasks | Home displays each persisted task title, deadline, number and selected status. |
| FR-03 | Display numbering | Numbers follow creation order by ascending stable ID; deleting a task closes the display gap; editing/status changes do not reorder tasks. |
| FR-04 | Add task | Add opens form with blank title, no chosen date and default Not Done; valid save inserts exactly one row. |
| FR-05 | Validate task | Trim title, require 1–150 characters and a real calendar date; reject invalid status. Invalid input cannot be saved. |
| FR-06 | Select deadline | Native Android date picker sets a date; dismissing picker preserves the previous value. Past and future dates are allowed. |
| FR-07 | Change status | Selecting any one of the three statuses persists that value; the other two are unselected. All direct and reverse transitions are allowed. |
| FR-08 | Edit task | Opens pre-filled form; save updates same ID, title, deadline and status. Cancel changes nothing. |
| FR-09 | Delete task | Confirmation names the task; Cancel does nothing; confirmed delete removes only that ID. |
| FR-10 | Display counters | Show counts for each status across all tasks; sum equals total list length; refresh on successful mutation. |
| FR-11 | Persist data | Force-close/reopen and device restart preserve saved tasks and statuses. |
| FR-12 | Show empty state | New database starts empty; no demo records; Add Task remains available. |
| FR-13 | Error recovery | On a database error, show readable message and allow retry; do not claim success or clear existing data. |
| FR-14 | Offline operation | With airplane mode enabled and Metro disconnected, an installed standalone APK supports all core actions. |
| FR-15 | Prevent duplicate saves | Disable relevant controls while write is pending; rapid taps cannot create accidental duplicate rows. |

## A4. Business rules

- BR-01: Every task has one stable SQLite integer ID. Display number is derived from list index, never persisted or used for mutation.
- BR-02: New task defaults to Not Done; user may choose any valid status before saving.
- BR-03: Status values must be exactly `Not Done`, `Done`, `Uploaded`. Done means work completed but submission not recorded; Uploaded means the user recorded submission elsewhere. The app does not enforce a one-way progression.
- BR-04: Final submission date is required and represents a local calendar day, not midnight UTC. Today and past dates are permitted; no automatic status changes when a deadline passes.
- BR-05: Duplicate titles are permitted because different assignments may have the same title; only accidental duplicate submissions of one form are prevented.
- BR-06: SQLite is the authoritative store; update visible state only after confirmed successful write, with readback/reconciliation as needed.
- BR-07: Delete is permanent within the app. Warn before deletion. Uninstalling/clearing app data may remove tasks; no backup/recovery guarantee.
- BR-08: Initial list order is oldest-created first (ascending ID). No reorder UI in v1.

## A5. Use cases

| Use case | Main flow | Alternate / failure flow |
|---|---|---|
| UC-01 Add | Home → Add → enter title → pick date → optional status → Save → new row shown | Invalid title/date: inline error; database failure: form remains with entered values. |
| UC-02 Change status | Home → tap status → persist by ID → selection and counters update | Same status: no-op; write failure: retain previous selection, show error. |
| UC-03 Edit | Home → row menu → Edit → modify fields → Save | Cancel/back: no mutation; missing row: refresh and show message. |
| UC-04 Delete | Home → row menu → Delete → confirm → refresh | Cancel: no changes; failure: retain row. |
| UC-05 Reopen offline | Launch installed APK in airplane mode → initialize existing DB → load list | Initialization/read failure: error state with Retry, never silently reset database. |

## A6. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | No internet connection, API key, account or remote service needed for app workflows. |
| NFR-02 | Use parameterized SQL for user input; never concatenate task title/date into SQL. |
| NFR-03 | Keep the SQLite database in the app's private storage; no external storage permissions. Do not claim encryption at rest beyond OS protections. |
| NFR-04 | Use TypeScript strict mode, reusable native components, and separation of UI/data logic. |
| NFR-05 | Use FlatList and async database APIs; target smooth operation with 1,000 tasks on a midrange Android device, subject to device testing. |
| NFR-06 | Aim for home ready within 2 seconds and mutations reflected within 500 ms on a suitable device under ordinary loads; these are test targets, not measured results. |
| NFR-07 | Minimum interactive touch target 48 dp, accessible labels/selected state, legible contrast and support for enlarged system text. |
| NFR-08 | Avoid destructive migrations, remote fonts/assets, and runtime analytics. No network-dependent feature. |
| NFR-09 | No hardcoded demo data in production. No task content in analytics or production logs. |
| NFR-10 | Database errors must not cause data loss or misleading successful notifications. |

# Part B — System Design Document (SDD)

## B1. Technology stack and architecture

| Layer | Technology |
|---|---|
| Design reference | Figma Make exported React + Vite + TypeScript project |
| Native UI | React Native with TypeScript and StyleSheet |
| Runtime/framework | Expo, stable SDK compatible with chosen packages |
| Application state | React hooks (`useState`, `useEffect`, `useCallback`) |
| Local data access | `expo-sqlite`, async API, `SQLiteProvider` / `useSQLiteContext` |
| Deadline picker | `@react-native-community/datetimepicker` compatible with selected Expo SDK |
| Safe area | `react-native-safe-area-context` |
| Icons | `lucide-react-native` + `react-native-svg` |
| Build | EAS Build standalone Android APK; optional local Android release build |
| Testing | TypeScript check, Expo Doctor, unit tests where supported, Android manual tests |

React Native handles both native presentation and local application/business logic. No HTTP backend, REST API, Express, FastAPI, or Node.js server is necessary. Node.js is only a development/build tool. Vite is only a design prototype environment, not the Android runtime. Prefer platform/system fonts or bundle any custom font locally.

```mermaid
flowchart TD
    F[Figma Make React/Vite reference] -->|Recreate as native components| H[Home Screen and Task Form]
    H --> U[useTasks controller hook]
    U --> V[Validation and date utilities]
    U --> R[Task Repository]
    R --> D[(Local SQLite: tasktrack.db)]
    D --> R
    R --> U
    U --> H
```

Runtime flow: user gesture → validation → parameterized repository call → SQLite commit → readback/update state → re-render list and counters. Do not duplicate task state in another persistent storage system.

## B2. Proposed workspace structure

If there is already a Vite workspace, keep it unchanged and create a native application directory such as `mobile/`. Otherwise use the Expo project root directly. Example native structure:

```text
TaskTrack/
  App.tsx
  app.json
  eas.json
  package.json
  tsconfig.json
  README.md
  assets/
    icon.png
  src/
    components/
      TaskCard.tsx
      StatusSelector.tsx
      TaskSummary.tsx
      TaskFormModal.tsx
      EmptyState.tsx
      ErrorState.tsx
    screens/
      HomeScreen.tsx
    database/
      migrations.ts
      taskRepository.ts
    hooks/
      useTasks.ts
    types/
      task.ts
    utils/
      dates.ts
      validation.ts
    constants/
      theme.ts
  tests/
    dates.test.ts
    validation.test.ts
    taskLogic.test.ts
```

Use a single screen with a modal; no navigation library is required. Files may be adjusted to existing project conventions without changing functionality.

## B3. Component responsibilities

| Component | Responsibility |
|---|---|
| App | Safe area and SQLite providers; initialization/failure boundary. |
| HomeScreen | Home layout, list, counters, modal visibility, edit/delete orchestration. |
| TaskCard | Read-only display of index/title/deadline; emit status and menu actions. |
| StatusSelector | Three mutually exclusive accessible pressable controls; disabled state. |
| TaskSummary | Derived counts from loaded tasks, no independent persistence. |
| TaskFormModal | Local draft values, date picker, validation, save/cancel. |
| useTasks | Load, create, edit, delete and update status; manage pending/error state; reconcile committed operations. |
| taskRepository | All SQL and row mapping; no UI dependencies. |
| migrations | Idempotent schema setup and future versioned migrations. |
| dates / validation | Pure local-calendar conversion, real-date validation and title/status checks. |

## B4. Database design

Database file: `tasktrack.db`. One table is sufficient. No foreign keys, no user table and no separately stored display number.

```sql
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 150),
    submission_date TEXT NOT NULL CHECK (
        submission_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
    ),
    status TEXT NOT NULL DEFAULT 'Not Done'
        CHECK (status IN ('Not Done', 'Done', 'Uploaded')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

`submission_date` format is constrained in SQL; actual calendar validity (including leap years) is checked in TypeScript. `created_at` and `updated_at` are internal UTC timestamps maintained by SQLite; they are not shown as deadlines. The primary key already supports ascending list retrieval, so no additional index is needed for this version.

```mermaid
erDiagram
    TASKS {
        integer id PK
        text title
        text submission_date
        text status
        text created_at
        text updated_at
    }
```

### B4.1 Migration strategy

Use `SQLiteProvider` with initialization callback and an error boundary/retry path. Read `PRAGMA user_version`; for version 0 create the table and set `PRAGMA user_version = 1` in a transaction. Never drop tables or reset on launch. Reject unsupported newer schema versions rather than downgrading. Optionally enable WAL with `PRAGMA journal_mode = WAL` outside the migration transaction. Initialization must finish before any queries. Use a fresh database for development tests, not the user's existing records.

### B4.2 SQL operations

Use async methods with bound parameters (`runAsync` / `getAllAsync` / `getFirstAsync`). Only trusted static SQL is eligible for `execAsync` (schema/migrations).

```sql
-- Read in stable order
SELECT id, title, submission_date, status, created_at, updated_at
FROM tasks ORDER BY id ASC;

-- Create
INSERT INTO tasks (title, submission_date, status) VALUES (?, ?, ?);

-- Edit
UPDATE tasks SET title = ?, submission_date = ?, status = ?,
    updated_at = CURRENT_TIMESTAMP WHERE id = ?;

-- Update status only
UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;

-- Delete
DELETE FROM tasks WHERE id = ?;
```

Inspect `lastInsertRowId` after insert and `changes` after update/delete; zero affected rows is not success for an intended existing row. No-op selecting the existing status can be handled in the controller without a write. Bind all user input and IDs. After a committed operation, refresh list from SQLite or apply the confirmed row change then reconcile; distinguish a successful mutation followed by failed readback from a failed mutation. Do not repeat a committed insert on refresh retry.

## B5. TypeScript contracts

```ts
export const TASK_STATUSES = ['Not Done', 'Done', 'Uploaded'] as const;
export type TaskStatus = typeof TASK_STATUSES[number];

export interface Task {
  id: number;
  title: string;
  submissionDate: string; // local calendar date YYYY-MM-DD
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TaskInput {
  title: string;
  submissionDate: string;
  status: TaskStatus;
}

export interface TaskRepository {
  getAll(): Promise<Task[]>;
  getById(id: number): Promise<Task | null>;
  create(input: TaskInput): Promise<number>;
  update(id: number, input: TaskInput): Promise<void>;
  updateStatus(id: number, status: TaskStatus): Promise<void>;
  remove(id: number): Promise<void>;
}
```

Map `submission_date` → `submissionDate` etc. at repository boundary. Validate input at controller/repository boundary before SQL. Do not rely on TypeScript alone for runtime validity.

## B6. State and concurrency

Home/controller state: `tasks`, `isLoading`, `error`, `isMutating` (or pending IDs), `formMode`, `editingTask`. Form owns unsaved `title`, `submissionDate`, `status` and validation errors. A synchronous in-flight guard prevents duplicate submissions even before React has re-rendered. For simplicity, serialize all mutations in v1; disable write controls while one mutation is pending. Do not block reading or scrolling. Avoid stale results from concurrent refreshes; centralize load/mutate/reload. A database write error preserves draft or old status. A committed write followed by a read failure must show a refresh error, not allow blindly retrying the write. Derive counters and task numbers from the same task array. FlatList `keyExtractor` must use `String(task.id)` rather than index.

### B6.1 Status model

```mermaid
stateDiagram-v2
    [*] --> NotDone
    NotDone --> Done
    Done --> Uploaded
    NotDone --> Uploaded
    Done --> NotDone
    Uploaded --> Done
    Uploaded --> NotDone
```

UI labels include spaces; diagram identifiers are shorthand. All transitions are manual and reversible. No status is changed based on date.

### B6.2 Create sequence

```mermaid
sequenceDiagram
    actor User
    participant Form
    participant Controller
    participant Repo
    participant SQLite
    User->>Form: Fill title, date, status and Save
    Form->>Controller: Validate draft and lock submission
    Controller->>Repo: create(input)
    Repo->>SQLite: Bound INSERT
    SQLite-->>Repo: Committed ID
    Repo-->>Controller: ID
    Controller->>Repo: getAll()
    Repo-->>Controller: Updated rows
    Controller-->>Form: Close after commit; refresh list
```

## B7. Calendar date handling

Do not use `toISOString().slice(0, 10)` for a picked local date or `new Date('YYYY-MM-DD')` for display. Use local `getFullYear()`, `getMonth()+1`, and `getDate()` with zero padding for storage; for picker initialization parse numeric year/month/day and construct a local date. Validate real dates through component round-trip (including leap years), and format display using explicit month labels or locale formatting. Canceling the Android picker must not change the stored draft. Device time zone changes must not shift persisted deadlines. Timestamps are separate from deadline values.

## B8. Offline and privacy

Store records only in SQLite inside private app storage. Bundle app icons and required assets. No runtime fetch calls, external fonts, upload services, ad SDKs, or cloud data sync. Consider Android backup configuration: set `android.allowBackup: false` if supported by the selected Expo config and inspect the generated manifest; OS/device transfer behavior is not guaranteed. Do not request unnecessary permissions. Build/test in airplane mode using a standalone APK, not Expo Go/Metro. If using Expo Updates, do not configure a remote update URL for this local-only app and disable update checks where appropriate for the selected SDK. No guaranteed device-to-device migration in v1.

# Part C — UI/UX Design Plan

## C1. Design goal

A simple, uncluttered, single-screen task list. The user should see task numbers, names, deadlines and current statuses without navigating to another page. Provide clear touch feedback and a short add/edit flow. Follow the supplied Figma Make design wherever possible; adapt browser-specific patterns and fixed viewport heights to native safe areas, text scaling, and Android keyboard behavior.

## C2. Information architecture and user flow

```mermaid
flowchart TD
    A[Launch] --> B[Home: counters and numbered list]
    B --> C[Add Task modal]
    C --> D[Pick date / choose status]
    D --> E{Valid and saved?}
    E -->|Yes| B
    E -->|No| C
    B --> F[Task menu]
    F --> G[Edit modal]
    G --> B
    F --> H[Delete confirmation]
    H --> B
    B --> I[Tap status directly]
    I --> B
```

Home is the only primary destination. Add/Edit use the same modal component. No bottom navigation, drawer or onboarding.

## C3. Home screen wireframe

```text
┌─────────────────────────────────────┐
│ TaskTrack                           │
│ Manage your tasks                   │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ │
│ │    2    │ │    1    │ │    1    │ │
│ │Not Done │ │  Done   │ │Uploaded │ │
│ └─────────┘ └─────────┘ └─────────┘ │
│ My Tasks                     4 tasks│
│ ┌─────────────────────────────────┐ │
│ │ 01  ML Assignment             ⋮ │ │
│ │     Due: 15 Dec 2026            │ │
│ │ [Not Done] [ Done ] [ Uploaded ]│ │
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │
│ │ 02  SPSS Lab Report           ⋮ │ │
│ │     Due: 16 Dec 2026            │ │
│ │ [Not Done] [ DONE ] [ Uploaded ]│ │
│ └─────────────────────────────────┘ │
│          More tasks (scroll)        │
│                                     │
│          + Add New Task             │
└─────────────────────────────────────┘
```

Header uses safe-area top inset. Summary has three equal-width cells and shows all statuses. The list scrolls independently with `FlatList`; the Add button remains accessible above bottom system navigation inset. TaskCard has serial badge, wrapping title, menu trigger, due-date row and three equal-width status options; use `flex:1` and allow wrapping if text is large. Avoid truncating required information; support multiple title lines. Task menu contains only Edit and Delete. On small devices or large font settings, allow the status labels to wrap or stack rather than clipping.

## C4. Add/Edit modal wireframe

```text
┌─────────────────────────────────────┐
│ Add New Task                     ×  │
│                                     │
│ Task Name *                         │
│ [ Enter task name                 ] │
│                                     │
│ Last Submission Date *              │
│ [ 📅 Select submission date       ] │
│                                     │
│ Task Status                        │
│ [Not Done] [ Done ] [ Uploaded ]    │
│                                     │
│ [ Cancel ]          [ Save Task ]   │
└─────────────────────────────────────┘
```

Edit heading: `Edit Task`; primary action: `Save Changes`. Prefill fields. Add default: Not Done. Date field opens native picker; show chosen date in human-readable form. Form uses keyboard-aware layout and scrolls if needed. Save is disabled during pending writes and for invalid required fields; show guidance/errors on interaction. Back/close/cancel discards unsaved draft without changing database. On write error keep the form open and preserve draft; on successful commit close it and show updated list (or explicit refresh error if readback failed).

## C5. Design tokens

| Token | Value / guidance |
|---|---|
| Primary / CTA | `#4F46E5` with white foreground |
| Canvas | `#F8FAFC` |
| Surface | `#FFFFFF` |
| Primary text | `#0F172A` |
| Secondary text | `#475569` |
| Border | `#E2E8F0` |
| Inactive status | `#F1F5F9` background / `#475569` text |
| Not Done selected | `#FEE2E2` background / `#B91C1C` text |
| Done selected | `#DBEAFE` background / `#1D4ED8` text |
| Uploaded selected | `#DCFCE7` background / `#166534` text |
| Error text | `#B91C1C` |
| Spacing scale | 4, 8, 12, 16, 24, 32 dp |
| Outer screen padding | 16 dp |
| Card padding / gap | 12–16 dp / 12 dp |
| Card radius | 12 dp |
| Button radius | 10–12 dp |
| Minimum touch target | 48 × 48 dp including menu, close and status controls |
| Typography | Native Android system sans (or locally bundled Inter if available) |
| Type scale | App title 28 sp bold; section 18 sp semibold; task title 16 sp semibold; body 14–16 sp; metadata 12–14 sp |
| Shadows | Subtle elevation 0–2 or simple borders |

Use color plus visible text and selected accessibility state; do not rely solely on color. Selected control may show a check icon if space allows. Light theme for v1, with consistent system bar styling. Preserve readable foreground/background contrast and verify on device.

## C6. UX states and microcopy

| State | UI behavior / copy |
|---|---|
| Initial loading | `Loading tasks…` with progress indicator. |
| Empty | `No tasks yet` / `Add your first task to get started.` |
| Title invalid | `Enter a task name (1–150 characters).` |
| Date missing/invalid | `Select a valid submission date.` |
| Write pending | `Saving…` where applicable; no repeated mutation. |
| Read failure | `Could not load tasks. Try again.` with Retry. |
| Write failure | `Could not save changes. Try again.` preserve draft/previous state. |
| Committed but refresh failed | `Change saved, but the task list could not refresh.` Retry refresh only. |
| Delete confirm | `Delete task?` / `Delete “{title}”? This cannot be undone.` / Cancel, Delete. |
| Missing record | `This task is no longer available.` Refresh list. |

Use native `Alert` for destructive confirmation. Accessibility: announce buttons with task context (e.g., `Mark ML Assignment as Done`); provide selected and disabled accessibility states, accessible menu/close labels, sufficient target size, and sensible focus order. Android Back dismisses modal/picker when appropriate. Do not make the counters behave like buttons. No automatic red overdue chip or reminder feature is required in v1.

## C7. Figma Make to React Native mapping

| Web pattern | Native equivalent |
|---|---|
| div / section | View |
| h1 / p / span | Text |
| button | Pressable (or native Button where appropriate) |
| input | TextInput |
| HTML date input | native DateTimePicker |
| scroll container / array.map list | FlatList for task list |
| CSS / Tailwind classes | StyleSheet and design tokens |
| lucide-react | lucide-react-native |
| Web modal / portal | React Native Modal / Alert |
| localStorage / demo state | SQLite repository; transient React state for draft only |

Do not copy browser DOM, CSS selectors, Vite imports, `window`, `document`, `localStorage`, or web-only UI libraries into native code. Inspect Figma export for colors, typography, spacing and icons, then recreate the visual hierarchy. Keep behavior from this SRS if prototype interactions differ. Report any material deviations from supplied visual source.

# Part D — Implementation & Testing Plan

## D1. Implementation phases

1. Inspect workspace, existing package manager, Figma export, Expo compatibility and current project state. Report a concise plan and preserve web source.
2. Initialize native Expo TypeScript project only if absent. Install compatible libraries; lock dependencies.
3. Define types, design tokens, local date utilities and validation; add unit tests for dates and task logic.
4. Implement SQLite initialization/migration and repository CRUD with bound SQL. Verify fresh/second initialization, stable ordering and persisted changes.
5. Build Home, status counters, FlatList, TaskCard, modal and empty/error states. Match supplied design with native components.
6. Integrate hook and real CRUD; remove production mock records. Implement modal validation, concurrency guard, delete confirmation and refresh handling.
7. Check accessibility, keyboard, safe areas, Android back, responsive layouts and offline behavior.
8. Run available checks; configure standalone APK profile; create README and record actual results. If build credentials or device unavailable, report exact limitation and give commands, not an invented build result.

## D2. Setup commands (for a new project only)

```bash
npx create-expo-app@latest TaskTrack --template blank-typescript
cd TaskTrack
npx expo install expo-sqlite @react-native-community/datetimepicker
npx expo install react-native-safe-area-context react-native-svg
npm install lucide-react-native
npx expo start
```

Use the existing package manager if project is already initialized. Check package compatibility with `npx expo install --check` and `npx expo-doctor`. Avoid unnecessary dependencies and version pins that conflict with the installed Expo SDK.

## D3. App configuration and APK

Example app config fields (merge with existing config, do not overwrite unrelated settings). Confirm package identifier with owner before public distribution; proposed local package is `com.tasktrack.app` and may need changing for uniqueness.

```json
{
  "expo": {
    "name": "TaskTrack",
    "slug": "tasktrack",
    "version": "1.0.0",
    "orientation": "portrait",
    "userInterfaceStyle": "light",
    "android": {
      "package": "com.tasktrack.app",
      "versionCode": 1,
      "allowBackup": false
    },
    "updates": { "enabled": false }
  }
}
```

Verify supported config fields and generated native manifest for selected SDK. Supply icon file and set icon path if available; use a locally bundled simple app icon otherwise. Example `eas.json`:

```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "developmentClient": false,
      "android": { "buildType": "apk" }
    },
    "production": {
      "android": { "buildType": "app-bundle" }
    }
  }
}
```

```bash
npx tsc --noEmit
npx expo install --check
npx expo-doctor
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
```

EAS cloud build requires an Expo account, connectivity and possibly plan/quota availability; it may prompt for credentials. Do not initiate a paid build or publish without permission. A standalone APK is the required sideloadable output; an AAB is for optional Play distribution only. Development builds/Expo Go are not substitutes for an offline standalone APK. If using a local build, document required Android SDK/JDK/signing setup for selected Expo version.

## D4. Test and acceptance matrix

| ID | Test | Expected result |
|---|---|---|
| T01 | Fresh install / first launch | Empty list; database schema exists, counters 0/0/0. |
| T02 | Add valid title/date | One row, number 01, Not Done by default. |
| T03 | Blank, whitespace-only or >150-character title | Save rejected; helpful error. |
| T04 | Missing/invalid date, leap date | Invalid rejected; real leap date accepted. |
| T05 | Native date picker cancel | Draft date unchanged. |
| T06 | Add three tasks | Numbers 01/02/03 in ascending ID order. |
| T07 | All six directed status transitions | Selected status persisted; counts match; order unchanged. |
| T08 | Edit title/date/status | Same ID; changed fields visible; cancel leaves original. |
| T09 | Delete middle task then add | Remaining display numbers contiguous; new task last; old IDs not reused. |
| T10 | Cancel delete | No record changed. |
| T11 | Force-close/reopen; reboot | All committed data survives. |
| T12 | Airplane mode; installed APK; Metro disconnected | Launch, add, edit, status update, delete and persistence work. |
| T13 | Rapid repeated Save / status taps | No accidental duplicate rows, no stale status/counters. |
| T14 | Title containing quotes, SQL-looking text, Bangla | Exact text persists safely; no SQL injection. |
| T15 | Change time zone, including Asia/Dhaka | Date remains same calendar day. |
| T16 | Simulated failed write | No false success; preserve form/previous state. |
| T17 | Simulated committed write and failed refresh | No duplicate on retry; refresh-only recovery. |
| T18 | Existing data, run migration twice | Existing records unchanged; schema version correct. |
| T19 | Small display, large font, keyboard, back button | No inaccessible controls or clipping; usable modal/list. |
| T20 | 1,000 generated test tasks in test DB only | Stable scroll; numbers correct; no crash; record timings if measured. |
| T21 | APK install and release cold launch | App opens without dev server or internet. |

Unit tests: title validation, status whitelist, date format/round-trip, leap-year validation, display number formatting, counters and transitions. Repository integration should be tested against actual SQLite on Android or appropriate supported test environment; mocks alone do not establish persistence. Record each test as PASS / FAIL / NOT RUN with reason; do not fabricate results. No test data in release DB.

## D5. Definition of done and deliverables

- Complete native TypeScript source, SQLite schema/migration and all required CRUD workflows.
- UI closely matches the supplied Figma reference or documented fallback design.
- No separate web server or runtime network requirement; no placeholder functionality.
- README: stack, workspace structure, setup, run, tests, offline data behavior, APK instructions and limitations.
- TypeScript and dependency checks executed where possible; test report with honest results.
- `app.json`, `eas.json`, and standalone APK if build access is available; otherwise reproducible APK commands and a clear blocker.
- Final agent response: changed files, design decisions/deviations, commands executed, pass/fail/not-run tests, known issues, and exact next steps.

## D6. Verified technical references

- Expo SQLite: https://docs.expo.dev/versions/latest/sdk/sqlite/
- Expo date picker: https://docs.expo.dev/versions/latest/sdk/date-time-picker/
- Expo SDK compatibility: https://docs.expo.dev/versions/latest/
- EAS Android APK: https://docs.expo.dev/build-reference/apk/
- EAS first build: https://docs.expo.dev/build/setup/

## D7. Owner decisions and assumptions

TaskTrack is a provisional app name. English light-theme UI, 150-character title limit, mandatory deadline, oldest-first order, noninteractive summary counters, local-only data and no backup UI are implementation defaults chosen to keep scope minimal. The actual Figma source has not been inspected by the author of this specification; it must be inspected by the coding agent if supplied. No app code, APK, runtime performance or device behavior has been tested as part of producing this specification. All performance and test outcomes remain to be verified during implementation.
