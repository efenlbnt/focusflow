<div align="center">

<img src="assets/images/icon.png" alt="FocusFlow app icon" width="96" />

# FocusFlow

**An offline-first Pomodoro timer, habit tracker and statistics app for iOS and Android, built with Expo and strict TypeScript.**

[![CI](https://github.com/efenlbnt/focusflow/actions/workflows/ci.yml/badge.svg)](https://github.com/efenlbnt/focusflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Expo SDK 58](https://img.shields.io/badge/Expo%20SDK-58-000020.svg)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61dafb.svg)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)
![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android-lightgrey.svg)

[**Download the Android APK**](https://github.com/efenlbnt/focusflow/releases/latest)

<sub>**TR:** FocusFlow; Pomodoro zamanlayıcı, alışkanlık takibi ve istatistikleri tek uygulamada toplayan, tamamen offline çalışan bir React Native (Expo) uygulamasıdır.</sub>

<img src="docs/media/demo-timer.gif" alt="Starting a tagged focus session and watching the countdown" width="260" />

</div>

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/media/focus-running.png" alt="Running timer, light theme" width="220" /><br /><sub>Timer (light)</sub></td>
    <td align="center"><img src="docs/media/focus-dark.png" alt="Timer, dark theme" width="220" /><br /><sub>Timer (dark)</sub></td>
    <td align="center"><img src="docs/media/habits-light.png" alt="Habits with streaks" width="220" /><br /><sub>Habits</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/media/stats-overview.png" alt="Weekly chart and tag breakdown" width="220" /><br /><sub>Statistics</sub></td>
    <td align="center"><img src="docs/media/stats-heatmap.png" alt="12-month activity heatmap" width="220" /><br /><sub>Activity heatmap</sub></td>
    <td align="center"><img src="docs/media/onboarding.png" alt="Onboarding" width="220" /><br /><sub>Onboarding</sub></td>
  </tr>
</table>

## Features

- **Pomodoro timer**: tagged focus sessions, short and long breaks with a configurable long-break cycle, optional auto-start of the next phase, and a local notification when a phase ends. Correct after backgrounding or closing the app.
- **Habits**: target weekdays per habit, streaks that skip non-target days, and correct behaviour across midnight.
- **Statistics**: weekly bar chart, focus time by tag (donut), 12-month activity heatmap and most productive hour.
- **Settings**: phase durations, theme (light/dark/system), live Turkish/English switch, daily habit reminder, JSON backup and restore.
- **Onboarding** on first launch, screen-reader labels, and reduced-motion support.
- **Fully offline**: all data lives in an on-device SQLite database. No account, no network calls.

## Engineering highlights

### Timestamp-based timer

A timer driven by a `setInterval` counter drifts and stops when the OS suspends the app. FocusFlow never counts ticks. The state stores when the current run started and how much time was accumulated before earlier pauses; the remaining time is always derived from `Date.now()`:

```text
elapsed   = accumulatedMs + (now - startedAt)    // while running
remaining = phaseDurationSec * 1000 - elapsed
```

The 250 ms interval in the UI only triggers a re-render; it holds no state, so a throttled or killed interval cannot change the result.

- **Pure state machine** (`src/features/timer/timerMachine.ts`): it never calls `Date.now()`; `now` is a parameter, and inputs are not mutated. Tests need no fake timers. The file has 100% line coverage.
- **Rehydration and catch-up**: the timer state is persisted. If a phase ended while the app was closed, it is detected on launch and recorded with its planned end time.
- **Accurate session records**: `elapsedSec` excludes paused time, and statistics are built from it. Completed phases are saved as `completed: true`; a focus phase stopped after at least 60 seconds is saved as `completed: false`.

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> running: start
    running --> paused: pause
    paused --> running: resume
    running --> finished: tick (now >= end)
    running --> idle: reset
    paused --> idle: reset
    finished --> idle: nextPhase
```

### Other decisions

- **Repositories tested against real SQLite.** Repository tests run in Node with in-memory `better-sqlite3` and the same migration files the app ships, so SQL and schema bugs are caught without a device. Repositories take `db` as their first argument instead of importing a global.
- **DST-safe date arithmetic.** Habit and statistics day keys are local `YYYY-MM-DD` strings; day arithmetic is done in UTC so daylight-saving changes cannot shift a streak. Tests cover DST transition days (and were run locally under several time zones).
- **Typed i18n.** i18next is augmented with the Turkish resources, so a missing or misspelled translation key is a compile error. A test also checks that the `tr` and `en` locales have identical key sets.
- **Hand-drawn charts.** Bar chart, donut and heatmap are drawn with `react-native-svg` (the heatmap is a single SVG), which avoids a charting dependency.

## Architecture

```mermaid
flowchart TD
    app["app/ — Expo Router screens (thin)"]
    features["src/features/&lt;feature&gt;/ — components, stores, pure logic"]
    ui["src/ui/ — design system and theme tokens"]
    db["src/db/ — Drizzle schema, migrations, repositories"]
    lib["src/lib/ — date helpers, i18n, notifications"]

    app --> features
    app --> ui
    features --> ui
    features --> db
    features --> lib
    db --> lib
```

Rules the codebase follows: screens in `app/` stay thin; business logic (timer, streaks, statistics, backup) is pure TypeScript; components read theme tokens instead of hard-coding colours or spacing; database row types are derived from the Drizzle schema; `any` is not used; all user-facing text goes through i18n keys.

```text
.
├── app/                    # Expo Router routes (tabs, onboarding)
├── src/
│   ├── features/
│   │   ├── timer/          # state machine, store, session recorder, notifications
│   │   ├── habits/         # streak logic, store, components
│   │   ├── stats/          # aggregation, SVG charts
│   │   ├── settings/       # store, backup, reminder
│   │   ├── tags/           # focus tags
│   │   └── onboarding/
│   ├── ui/                 # design system: theme tokens, components
│   ├── db/                 # schema, migrations, repositories
│   └── lib/                # date helpers, i18n (tr/en), notifications
├── __tests__/              # Jest unit, repository and component tests
├── docs/                   # plan, progress log, media
└── .github/workflows/      # CI and EAS build
```

## Tech stack

| Technology                          | Why                                                                           |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| Expo SDK 58, React Native 0.88      | One codebase for iOS and Android without maintaining native projects.         |
| TypeScript (strict)                 | Compile-time safety; `any` is not allowed.                                    |
| Expo Router                         | File-based navigation keeps route files thin.                                 |
| Zustand                             | Small stores with little boilerplate; `persist` covers timer and settings.    |
| expo-sqlite + Drizzle ORM           | Typed queries and versioned, committed migrations over on-device SQLite.      |
| i18next                             | Turkish and English from one set of typed keys, switchable without a restart. |
| react-native-svg                    | Charts are simple enough to draw directly, with no extra charting dependency. |
| Reanimated 4                        | UI-thread animations that keep the timer ring smooth.                         |
| expo-notifications                  | Local phase-end notifications and the daily habit reminder.                   |
| Jest + React Native Testing Library | Fast logic tests and component tests; `better-sqlite3` for repository tests.  |
| ESLint, Prettier, GitHub Actions    | Style and type checks enforced on every push.                                 |
| EAS Build                           | Reproducible Android APK builds.                                              |

## Getting started

Requirements: Node.js 22.13 or newer and npm, plus the Expo Go app on a phone, an iOS Simulator or an Android emulator.

```bash
git clone https://github.com/efenlbnt/focusflow.git
cd focusflow
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `i` / `a` in the terminal for a simulator or emulator. No environment variables are required.

### Scripts

| Script                  | Purpose                                          |
| ----------------------- | ------------------------------------------------ |
| `npm start`             | Start the Expo dev server                        |
| `npm run ios`           | Start and open the iOS Simulator                 |
| `npm run android`       | Start and open an Android emulator               |
| `npm run lint`          | ESLint                                           |
| `npm run typecheck`     | `tsc --noEmit`                                   |
| `npm run format`        | Prettier, write changes                          |
| `npm run format:check`  | Prettier, check only (used in CI)                |
| `npm test`              | Jest                                             |
| `npm run test:coverage` | Jest with coverage and thresholds (used in CI)   |
| `npm run db:generate`   | Generate a Drizzle migration after a schema edit |
| `npm run build:apk`     | EAS Build, Android APK (`preview` profile)       |

After generating a migration, restart Metro with `npx expo start -c` so the inlined `.sql` files are picked up.

## Testing and quality

```bash
npm run lint && npm run format:check && npm run typecheck
npm run test:coverage
```

- 421 tests in 31 suites: pure logic, repositories on real SQLite, stores, and screen-level component tests.
- Overall coverage is about 89% of lines (89% statements, 82% branches, 82% functions).
- `jest` enforces thresholds: global 85% lines / 75% branches, and 90% lines and branches per file for the core logic (`timerMachine`, `sessionRecorder`, `streak`, `date`, `aggregate`, `backup`).
- CI runs lint, format check, typecheck and tests with coverage on every push and pull request to `main`.

## Building the APK

```bash
npm run build:apk
```

This runs `eas build -p android --profile preview` and needs an Expo account (`npx eas login`). Pushing a `v*` tag runs the same build in GitHub Actions (`.github/workflows/eas-build.yml`; requires an `EXPO_TOKEN` secret). The build runs on EAS servers and the APK is attached to a [GitHub Release](https://github.com/efenlbnt/focusflow/releases/latest) manually.

## Roadmap and known limitations

| #   | Step                                                               | Status |
| --- | ------------------------------------------------------------------ | ------ |
| 01  | [Project skeleton and CI](docs/plan/01-proje-iskeleti-ve-ci.md)    | Done   |
| 02  | [Design system and theming](docs/plan/02-tasarim-sistemi.md)       | Done   |
| 03  | [Data layer (SQLite + Drizzle)](docs/plan/03-veri-katmani.md)      | Done   |
| 04  | [Pomodoro timer](docs/plan/04-pomodoro-zamanlayici.md)             | Done   |
| 05  | [Habit tracking](docs/plan/05-aliskanlik-takibi.md)                | Done   |
| 06  | [Statistics](docs/plan/06-istatistikler.md)                        | Done   |
| 07  | [Notifications and settings](docs/plan/07-bildirim-ve-ayarlar.md)  | Done   |
| 08  | [Onboarding and visual polish](docs/plan/08-onboarding-ve-cila.md) | Done   |
| 09  | [Tests, EAS build and release](docs/plan/09-test-build-yayin.md)   | Done   |

The plan documents are written in Turkish.

**Not yet verified on a physical device:** a phase-end notification while the app is fully closed, delivery delay under Android Doze, the daily reminder notification, and 60 fps animations.

**Out of scope for 1.0 (see [`docs/BACKLOG.md`](docs/BACKLOG.md)):** home-screen widget, Live Activity / Dynamic Island, cloud sync, app blocking during focus, and a web demo (`expo-sqlite` on the web needs wasm and COOP/COEP headers). Past days cannot be backfilled for habits.

## License

[MIT](LICENSE) © 2026 efenlbnt
