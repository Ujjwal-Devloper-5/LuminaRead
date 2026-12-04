# Contribution Guidelines

Thank you for contributing to **LuminaRead**!

- Follow our [Code of Conduct](CODE_OF_CONDUCT.md).
- Search [existing issues](https://github.com/Ujjwal-Devloper-5/LuminaRead/issues) before opening a new one.
- Keep pull requests focused, clean, and covered by tests/lint checks.

## Prerequisites

- **Node.js** (`>= 24`) and **pnpm** (`11.x`)
- **Rust & Cargo** (`stable`) — see the [Tauri prerequisites guide](https://v2.tauri.app/start/prerequisites/) for OS dependencies.

## Getting Started

```bash
git clone --recursive https://github.com/Ujjwal-Devloper-5/LuminaRead.git
cd LuminaRead

cp apps/readest-app/.env.local.example apps/readest-app/.env.local
pnpm install
pnpm --filter @readest/readest-app setup-vendors
```

### Development

```bash
# Desktop / Tauri app (development)
pnpm tauri dev

# Web app only
pnpm dev-web

# Production builds
pnpm tauri build
pnpm --filter @readest/readest-app build-web
```

### Android & iOS Builds

```bash
# Android APK (from apps/readest-app)
pnpm tauri android build

# iOS / iPadOS (macOS + Xcode)
pnpm tauri ios build
```

## Verification Before Opening a PR

All pull requests and pushes to `main` are automatically verified by [ci-cd.yml](.github/workflows/ci-cd.yml):

```bash
pnpm --filter @readest/readest-app lint
pnpm --filter @readest/readest-app test:pr:web:unit
pnpm --filter @readest/readest-app test:extension
cd apps/readest-app/src-tauri && cargo fmt --check && cargo test -p Readest --lib
```
