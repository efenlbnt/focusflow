# FocusFlow

An offline-first focus and habit tracking app for iOS and Android, built with React Native (Expo) and TypeScript.

[![CI](https://github.com/efenlbnt/focusflow/actions/workflows/ci.yml/badge.svg)](https://github.com/efenlbnt/focusflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Expo SDK 58](https://img.shields.io/badge/Expo%20SDK-58-000020.svg)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61dafb.svg)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)

> **TR:** FocusFlow; Pomodoro zamanlayıcı, alışkanlık takibi ve istatistikleri tek uygulamada toplayan, tamamen offline çalışan bir React Native (Expo) projesidir. Proje geliştirme aşamasındadır.

## Status

**Early development.** The repository currently contains the project skeleton only: an Expo Router app with four placeholder tabs, strict TypeScript, ESLint + Prettier, a Jest setup with one smoke test and a GitHub Actions pipeline. None of the product features listed under [Planned features](#planned-features) are implemented yet. Progress is tracked step by step in the [Roadmap](#roadmap).

## Screenshots

No screenshots yet — the screens are still placeholders. Images will be added under `docs/media/` once the UI steps of the roadmap are complete.

## What exists today

- Expo Router app with four tabs: Focus, Habits, Stats and Settings (placeholder screens, Turkish labels)
- TypeScript in `strict` mode with the `@/` path alias mapped to `src/`
- ESLint (flat config, `eslint-config-expo`) and Prettier
- Jest (`jest-expo`) with React Native Testing Library and one smoke test for the Focus screen
- GitHub Actions workflow that runs install, lint, typecheck and tests on every push and pull request to `main`

## Planned features

Not implemented yet. Each item maps to a step in the [Roadmap](#roadmap).

- Pomodoro timer with tagged focus sessions
- Daily habit tracking with streaks
- Statistics: weekly chart and a GitHub-style activity heatmap
- Local notifications and user settings
- Fully offline, with on-device SQLite storage
- Turkish and English localisation
- Onboarding flow

## Tech stack

### In use

| Technology                                      | Why                                                                        |
| ----------------------------------------------- | -------------------------------------------------------------------------- |
| Expo SDK 58 / React Native 0.88                 | One codebase for iOS and Android without maintaining native projects.      |
| TypeScript (strict)                             | Catches type errors at compile time; `any` is not allowed in this project. |
| Expo Router                                     | File-based navigation keeps route files thin and easy to locate.           |
| ESLint + Prettier                               | Consistent style and static checks, enforced in CI.                        |
| Jest (jest-expo) + React Native Testing Library | Unit tests for pure business logic and component tests for screens.        |
| GitHub Actions                                  | Runs lint, typecheck and tests on every push and pull request.             |

### Planned

| Technology                                            | Why                                                                   |
| ----------------------------------------------------- | --------------------------------------------------------------------- |
| Zustand                                               | Small state library with little boilerplate for feature-level stores. |
| expo-sqlite + Drizzle ORM                             | Local persistence with typed queries and versioned migrations.        |
| react-native-reanimated, react-native-gesture-handler | UI-thread animations and gestures (already installed, not used yet).  |
| expo-notifications                                    | Local notifications when a focus session ends.                        |
| i18next                                               | Turkish and English translations from a single set of keys.           |
| EAS Build                                             | Reproducible Android APK and iOS simulator builds.                    |

## Architecture

The diagram shows the target layering defined for the project. Today only the `app/` layer contains code; the `src/` folders are empty placeholders.

```mermaid
flowchart TD
    app["app/ — Expo Router screens (thin)"]
    features["src/features/&lt;feature&gt;/ — components, hooks, stores, logic"]
    ui["src/ui/ — design system and theme tokens"]
    db["src/db/ — schema, migrations, repositories"]
    lib["src/lib/ — shared helpers"]

    app --> features
    app --> ui
    features --> ui
    features --> db
    features --> lib
```

Design rules for the project (the code that applies them lands in later steps):

- Business logic (timer state machine, streak calculation, statistics) is written as pure TypeScript functions so it can be unit tested without rendering anything.
- The timer never relies on a `setInterval` counter. The start timestamp is stored and the remaining time is derived from `Date.now()`, which keeps it correct after backgrounding or an app restart.
- Components do not hard-code colours or spacing; they read theme tokens from `src/ui`.
- Database row types are derived from the Drizzle schema.

### Folder structure

```text
.
├── app/                    # Expo Router routes
│   ├── _layout.tsx         # Root layout
│   └── (tabs)/             # Tab navigator
│       ├── _layout.tsx
│       ├── index.tsx       # Focus
│       ├── habits.tsx      # Habits
│       ├── stats.tsx       # Stats
│       └── settings.tsx    # Settings
├── __tests__/              # Jest tests
├── src/
│   ├── features/           # Feature modules (empty for now)
│   ├── ui/                 # Design system (empty for now)
│   ├── db/                 # Schema, migrations, repositories (empty for now)
│   └── lib/                # Helpers (empty for now)
├── assets/                 # App icons and splash image
├── docs/                   # Step-by-step plan, progress log, media
└── .github/workflows/      # CI
```

## Getting started

Requirements: Node.js 22.13 or newer (CI runs Node 22) and npm. To run the app you need either the Expo Go app on a phone, an iOS Simulator or an Android emulator.

```bash
git clone https://github.com/efenlbnt/focusflow.git
cd focusflow
npm install
npm start
```

`npm start` launches the Expo dev server. From there, scan the QR code with Expo Go or pick a platform in the terminal. Platform shortcuts:

```bash
npm run ios       # open in the iOS Simulator
npm run android   # open in an Android emulator
npm run web       # open in the browser
```

No environment variables are required.

## Testing and code quality

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run format      # Prettier (writes changes)
npm test            # Jest
```

The test suite currently contains a single smoke test (`__tests__/focus-screen.test.tsx`); feature tests are added with each roadmap step.

## Roadmap

| #   | Step                                                               | Status  |
| --- | ------------------------------------------------------------------ | ------- |
| 01  | [Project skeleton and CI](docs/plan/01-proje-iskeleti-ve-ci.md)    | Done    |
| 02  | [Design system and theming](docs/plan/02-tasarim-sistemi.md)       | Done    |
| 03  | [Data layer (SQLite + Drizzle)](docs/plan/03-veri-katmani.md)      | Done    |
| 04  | [Pomodoro timer](docs/plan/04-pomodoro-zamanlayici.md)             | Done    |
| 05  | [Habit tracking](docs/plan/05-aliskanlik-takibi.md)                | Done    |
| 06  | [Statistics](docs/plan/06-istatistikler.md)                        | Planned |
| 07  | [Notifications and settings](docs/plan/07-bildirim-ve-ayarlar.md)  | Planned |
| 08  | [Onboarding and visual polish](docs/plan/08-onboarding-ve-cila.md) | Planned |
| 09  | [Tests, EAS build and release](docs/plan/09-test-build-yayin.md)   | Planned |

The plan documents are written in Turkish.

### Known gaps

- All four screens are placeholders; no feature is functional yet.
- Test coverage is limited to one smoke test.
- Tab titles are hard-coded in Turkish until localisation is added.
- No screenshots or release builds are available yet.

## License

[MIT](LICENSE) © 2026 efenlbnt
