# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-13

### Added

- **Project foundation**: Expo SDK 58 app with Expo Router, strict TypeScript, ESLint, Prettier, Jest with React Native Testing Library, and a GitHub Actions CI pipeline (lint, format check, typecheck, tests with coverage).
- **Design system**: theme tokens with light and dark themes and a set of reusable UI components.
- **Data layer**: on-device SQLite through expo-sqlite and Drizzle ORM with committed migrations and typed repositories.
- **Pomodoro timer**: timestamp-based pure state machine, tagged focus sessions, short and long breaks with a long-break cycle, pause and resume, optional auto-start of the next phase, phase-end local notification and haptics, recovery of a phase that ended while the app was closed, and session records with paused time excluded.
- **Habits**: target weekdays, streak calculation that skips non-target days, midnight rollover and DST-safe date handling.
- **Statistics**: weekly bar chart, focus time by tag, 12-month activity heatmap and most productive hour, drawn with react-native-svg.
- **Settings**: phase durations, theme, live Turkish/English language switch, daily habit reminder, and JSON backup and restore.
- **Onboarding** shown on first launch, plus accessibility labels and reduced-motion support.
- **Release tooling**: EAS Build configuration (`preview` profile builds an Android APK), a GitHub Actions workflow that starts the build on `v*` tags, and an original app icon.
- Test suite of 421 tests with coverage thresholds (global and per-file for the core logic).

### Notes

- Not yet verified on a physical device: phase-end notification while the app is fully closed, Android Doze delivery delay, the daily reminder notification, and 60 fps animations.
- There is no web demo: `expo-sqlite` on the web requires wasm and COOP/COEP headers.
- The APK is built by EAS and attached to the GitHub Release manually.

[1.0.0]: https://github.com/efenlbnt/focusflow/releases/tag/v1.0.0
