# TaskTrack native design reference

Source inspection, not a rendered or measured device test. Measurements below are nominal CSS pixels (Tailwind's default scale); use dp for native layout and scalable text. [Specification](./TaskTrack_Development_Specification%20(1).md) governs behavior.

## (a) Screen and component inventory

[App.tsx](../Frontend/src/App.tsx) contains the only screen (App), its inline header, summary, list states and footer, plus StatusSelector, TaskCard, Dialog, Calendar and TaskForm. Delete confirmation and the developer preview panel are inline in App; there are no separate routed screens. [main.tsx](../Frontend/src/main.tsx) mounts App in the [HTML shell](../Frontend/index.html). [index.css](../Frontend/src/index.css) defines the Tailwind v4 theme and base styles; [package.json](../Frontend/package.json) and [vite.config.ts](../Frontend/vite.config.ts) describe the web toolchain.

## (b) Home

Keep the header and footer outside the scrolling list. Header: 16 side padding, 24 top; 48-square indigo clipboard tile next to “TaskTrack” / “Manage your tasks”. After 24, three equal tinted summary cells separated by 8: count and icon above label. These are readouts, not buttons. After another 24, “My Tasks” opposite a white outlined count pill (singular/plural). List starts 12 below.

Cards are white with a hairline border, 16 padding and 12 between cards. Top row: 32 circular number badge, wrapping title above a CalendarDays icon and “Due: DD MMM YYYY”, trailing vertical ellipsis. Use the list index + 1 padded to two digits, never the row ID for the badge. Below, three equal status buttons with 6 between them; only the selected one has a check, colored border and bold label. White footer with top rule, 16 side padding, 12 top, bottom inset clearance; full-width 52-high indigo “+ Add New Task”. Use minimum heights so text can grow.

## (c) Shared Add/Edit form

Centered white scrollable dialog, radius 20, dim slate backdrop, 16 padding (20 on wider view). Bold heading and X; required red asterisks for Task Name and Last Submission Date. Canvas-colored outlined name input and calendar button have 10 radius, 48 minimum height and 12 horizontal padding. Labels sit 8 above controls; field groups are 16 apart. Same three-way selector under “Task Status”. Right-aligned Cancel and indigo Save Task / Save Changes, 8 apart, 24 above actions. Add starts blank/Not Done; edit starts with the row's values. Inline red messages on invalid submit; a failed save leaves draft and error banner in the dialog. Native form must scroll above keyboard and handle Back. Use the Android date dialog, not the prototype's calendar sheet.

## (d) Menu and destructive confirmation

The 48-square ellipsis opens a right-aligned white bordered menu (144 wide, radius 12), flipped above when space below is tight. Two 48-high actions only: Pencil/Edit and red Trash2/Delete. Outside click or Escape dismisses. Close the native menu before opening edit or confirmation. Web confirmation centers a red trash tile, “Delete task?”, the quoted title and irreversible-action warning, then outlined Cancel and red Delete. Use Android Alert with the same decision and named task, not a second custom modal.

## (e) Empty, loading and errors

Center the state in the list area. Empty: clipboard tile, “No tasks yet”, “Add your first task to get started.”, zero counters and Add available. Loading: indigo spinner and “Loading tasks…”. Read failure: red alert tile, “Could not load tasks. Try again.” and Retry. Both unavailable states show dashes rather than zero and omit the total pill. Write failures show a red banner in the form or above the list. The web footer remains visible throughout; do not infer a usable database from that. Pending, missing-record and committed-but-refresh-failed states must follow C6, not preview controls.

## (f) Tokens compared with C5

| Token | Observed in export | C5 comparison / native treatment |
|---|---|---|
| Primary / surface / canvas | #4F46E5 on CTA with #FFFFFF lettering; #FFFFFF cards; #F8FAFC canvas | Match. |
| Ink / secondary / outline | #0F172A / #475569 / #E2E8F0 | Match. |
| Idle / error | #F1F5F9 with #475569; #B91C1C danger | Match. Error banners add red-50 fill and red-200 line. |
| Selected fill / ink / outline | Not Done #FEE2E2 / #B91C1C / #FECACA; Done #DBEAFE / #1D4ED8 / #BFDBFE; Uploaded #DCFCE7 / #166534 / #BBF7D0 | All fills and inks match. Outlines and applying each pair to its summary cell are extra detail. |
| Accents | #EEF2FF badge and empty tile; #4338CA badge ink / CTA hover; red-100 destructive tile | Additional to C5. No hover on touch. |
| Spacing | Main rhythm 4/8/12/16/24/32; also 2 pill padding, 6 date/selector gaps, 10 summary/pill padding, 20 wider-dialog padding, -8 menu offset | Main rhythm matches; supplemental sizes not in C5. Outer padding 16; card padding/gap 16/12 match. |
| Radii | Card/summary/menu 12, controls/inputs 10, header icon 14, state tiles 16, centered dialog 20, sheet 24, circular badge/pill | Card and buttons match; other shapes supplement C5. |
| Targets | Menu, close, actions and selectors nominally 48 high; footer CTA 52 | Matches minimum height; height alone does not guarantee width at narrow sizes. Allow wrapping/stacking and preserve 48 × 48 dp. |
| Typeface and scale | Tailwind system sans, no custom face. Title 28/32 bold; section 18/24 semibold; title on card 16/20 semibold; body/buttons 14–16, metadata 12–14. Weights 400/500/600/700 | Matches hierarchy; Android system sans substitutes for browser stack. Extra: counters 26/28 bold, dialogs 20 bold, calendar selection 24 bold, tabular numbers and tight title/heading tracking. Avoid fixed line boxes at large scales. |
| Depth | Card 0 1px 2px #0F172A06, header icon 0 3px 8px #4F46E52B, menu shadow-lg, dialog shadow-xl, slate-950/35 scrim | Card matches subtle C5 intent; overlay/logo effects more pronounced. Use separation/border and modest native elevation, not CSS shadows. |
| Non-app chrome | Desktop #E9EDF8 backdrop, #F5F4FF gradient / #C9D2E9 dots, 28 radius frame, #25346A24 shadow / #FFFFFF80 ring; #CBD5E1 scrollbar. Preview #D5DDEE / #F6F8FD. Calendar #3730A3 ink, indigo accents | Not C5 app tokens. Omit desktop shell, scrollbar styling, preview UI and custom calendar. |

Lucide glyphs: ClipboardList (brand/empty), ListTodo, Check, CloudUpload (summary), Check (selection), CalendarDays (deadline), MoreVertical, Pencil, Trash2, Plus, X, AlertCircle and LoaderCircle. Typical inline sizes 14–21; brand 25, empty 27, spinner 28. ChevronLeft/Right and Code2 are calendar/preview only. Preserve text, contrast and selected state independently of color.

## (g) Behavior to keep or replace

Four hardcoded tasks, an in-memory array and a counter starting at ID 5 simulate persistence; reload loses edits. No task localStorage. Start native with empty SQLite, order by ascending stable ID, and derive counts and numbers. No automatic status changes, deadline triggers, user filters or extra product screens were found. Keep manual reversible selection and current-status no-op. Drop Preview state switching, Fail next save and the 650 ms simulated retry. Use real reads, serialized writes, and refresh-only retry after commit. The web form counts UTF-16 units; use trimmed Unicode code points. It opens a custom calendar with month/year navigation, not an HTML date input; replace JS parsing/Intl validation and formatting with CL-04/05.

## (h) Web-only implementation

Do not import the export. Leave React DOM, Vite/Figma plugins, Tailwind/CSS, lucide-react, HTML dialog/showModal, DOM refs/measurements, document/window listeners, browser focus, viewport sizing, CSS animations and safe-area environment variables behind. No shadcn/Radix, router or motion library appears in the app dependencies; none is required.

## (i) C7 native mapping

| Actual web element/component | Native counterpart |
|---|---|
| App main/section/header/footer; dl/dt/dd | Safe-area-aware Views and Text; summary is informational. |
| Scroll div, ul/map, TaskCard li | FlatList keyed by SQLite ID; View/Text card with wrapping title and calendar metadata. |
| StatusSelector, ellipsis, CTA buttons | Pressable with contextual labels, selected/disabled state and scalable Text. |
| Anchored menu, Dialog, TaskForm form/input | One overlay state and at most one RN Modal; keyboard-aware scrolling form with TextInput and inline errors. |
| Calendar and date trigger | Labeled Pressable → imperative Android date picker. Dismiss preserves draft. |
| Destructive HTML dialog | Native Alert naming the selected task. |
| LoaderCircle/spinner and retry button | ActivityIndicator, status Text and Retry Pressable. |
| Theme/CSS and lucide-react | StyleSheet tokens and native icons per CL-06. |
| App demo array and nextId | SQLite repository/controller; use React state for loaded snapshot and unsaved draft. |

## (j) Assets

The only raster found is [public/favicon.png](../Frontend/public/favicon.png), 96 × 96 RGBA. Not used for Home artwork or needed for its native recreation; do not assume it is release launcher artwork. No bundled fonts, photos or illustrations. Use system text and local icon components; no remote asset required.
