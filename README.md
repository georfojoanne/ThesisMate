# ThesisMate

ThesisMate is a mobile app for thesis and capstone groups. It keeps a group's stages, tasks, materials, budget and members in one place, and stores everything on the device so it works without an internet connection or an account.

Built with [Expo](https://expo.dev) (SDK 58), React Native and Expo Router, with data stored in SQLite through `expo-sqlite`.

## Features

| Tab | What it does |
| --- | --- |
| **Dashboard** | Project overview: overall completion, upcoming tasks, team and budget summary. |
| **Stages** | The thesis roadmap (Planning → Research → Documentation → Design & Development → Testing → Finalization). Each stage's progress and status come from the tasks assigned to it. |
| **Tasks** | Create, edit and delete tasks. Each task has a stage, an assignee, a due date, a status (to do, in progress, done) and a priority (low, medium, high). The list can be filtered by status. |
| **Materials** | A shopping checklist of project supplies with quantity, unit and unit cost. Tick items off as they are purchased. |
| **Finances** | Record member contributions and project expenses (optionally linked to a material). Shows totals and the remaining balance in pesos (₱). |
| **Members** | Add, edit and remove group members with their role and responsibility. Deleting a member unassigns their tasks; it does not delete them. |

On first launch the app creates a sample project ("Smart Campus Companion") with four members, six stages, and some tasks, materials and finance records, so every screen has data to show.

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) LTS
- One of:
  - [Expo Go](https://expo.dev/go) on an Android or iOS phone, or
  - an [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/) or [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)

### Install and run

```bash
npm install
npx expo start
```

Then scan the QR code with Expo Go, or press `a` (Android) or `i` (iOS) in the terminal to open an emulator.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run android` | Start and open on Android |
| `npm run ios` | Start and open on iOS |
| `npm run lint` | Run ESLint (`expo lint`) |
| `npx tsc --noEmit` | Type-check the project |

> **Warning:** `npm run reset-project` comes from the Expo starter template. It moves `src/app` into an `example` folder and leaves a blank app. Don't run it on this project.

## Project structure

```
src/
├── app/                      # Screens (Expo Router: one file per route)
│   ├── _layout.tsx           # Root layout: theme, database provider, tab bar
│   ├── index.tsx             # Dashboard
│   ├── stages.tsx
│   ├── tasks.tsx
│   ├── materials.tsx
│   ├── finances.tsx
│   └── members.tsx
├── components/
│   ├── app-tabs.tsx          # Native bottom tab navigator
│   └── thesismate/
│       ├── database-provider.tsx  # Opens the database and shares it with screens
│       └── ui.tsx                 # Shared UI: Screen, Header, Card, ProgressBar, etc.
├── db/
│   ├── database.ts           # Opens thesismate.db, runs migrations, seeds first run
│   ├── migrations.ts         # Versioned schema migrations
│   ├── queries.ts            # All reads, writes and formatting helpers
│   ├── seed.ts               # Sample data inserted on first launch
│   └── types.ts              # Row types for each table
├── hooks/
│   └── use-project-data.ts   # Loads project data for screens and refreshes it
└── constants/
    ├── theme.ts              # Colors and brand palette (light and dark)
    └── thesismate-data.ts    # Source data for the seed
```

## Data storage

All data lives in a local SQLite database, `thesismate.db`, on the device. Nothing is synced to a server. Uninstalling the app (or clearing its data) deletes the database.

**Tables:** `projects`, `members`, `stages`, `tasks`, `materials`, `contributions`, `expenses`, plus `app_meta` for internal flags.

How the database is set up:

- **One project per install.** The app expects exactly one row in `projects` and stops with an error message if it finds anything else, without changing existing data.
- **Migrations.** The schema version is tracked with SQLite's `PRAGMA user_version` (currently version 3). Migrations in [src/db/migrations.ts](src/db/migrations.ts) run in order inside transactions when the app starts.
- **Integrity.** Foreign keys are enabled. `CHECK` constraints validate task status and priority and keep amounts positive. Triggers stop a task or expense from pointing at a stage, member or material from a different project.
- **Money** is stored as integer centavos (`*_cents` columns) to avoid floating-point rounding errors.

To change the schema, add a new `if (currentVersion < N)` step to `migrateDatabase` and bump `CURRENT_SCHEMA_VERSION`. Don't edit an earlier migration, because existing installs have already run it.

## Tech stack

- Expo SDK 58, React Native 0.88, React 19
- Expo Router with native tabs (typed routes enabled)
- `expo-sqlite` for local storage
- React Compiler enabled (`experiments.reactCompiler` in `app.json`)
- TypeScript, ESLint (`eslint-config-expo`)

## License

MIT. See [LICENSE](LICENSE).
