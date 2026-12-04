<div align="center">
  <img src="./data/icons/luminaread-book.png" alt="LuminaRead Logo" width="160" />
  <h1>LuminaRead</h1>
  <p><strong>A fast, modern, cross-platform e-book reader with built-in Google Drive sync.</strong></p>

[![CI/CD](https://github.com/Ujjwal-Devloper-5/LuminaRead/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/Ujjwal-Devloper-5/LuminaRead/actions/workflows/ci-cd.yml)
[![Latest Release](https://img.shields.io/github/v/release/Ujjwal-Devloper-5/LuminaRead?color=blue)](https://github.com/Ujjwal-Devloper-5/LuminaRead/releases/latest)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-teal)](LICENSE)
![Platforms](https://img.shields.io/badge/platforms-Linux%20%7C%20macOS%20%7C%20Windows%20%7C%20Android%20%7C%20iOS%20%2F%20iPadOS%20%7C%20Web-green)

</div>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#downloads">Downloads</a> •
  <a href="#google-drive-sync">Google Drive Sync</a> •
  <a href="#building-from-source">Build from Source</a> •
  <a href="#license--credits">License &amp; Credits</a>
</p>

---

## Features

| Feature | Description |
| --- | --- |
| **Multi-Format Reader** | Read **EPUB, PDF, MOBI, KF8 (AZW3), FB2, CBZ, TXT, HTML, and Markdown** cleanly across desktop and mobile. |
| **Google Drive Cloud Sync** | Built-in self-hosted **Google Drive** sync keeps your books, reading progress, highlights, and notes synced under `/LuminaRead/` — zero paywalls or third-party account sign-in required. |
| **Parallel Read** | Open two books or translations side-by-side in synchronized split view. |
| **Highlights, Notes & Export** | Highlight text, write margin notes, export Markdown, and import annotations cleanly. |
| **Scroll & Paginated Modes** | Switch seamlessly between smooth scrolling, paginated layout, reading ruler, paragraph focus, and custom themes/fonts. |
| **Dictionaries & Lookup** | Built-in Wikipedia/Wiktionary lookup plus local dictionary support (Yomitan ZIP, StarDict, MDict). |
| **Audiobooks, TTS & Read-Along** | Multilingual Text-to-Speech, EPUB 3 Media Overlays, and local M4B/MP3 pairing. |
| **OPDS, Calibre & Web Clipping** | Browse OPDS catalogs, clip web articles, and sync progress with KOReader devices. |
| **Privacy-First** | Telemetry, third-party SaaS sign-in, and subscription paywalls are disabled by default. |

---

## Downloads

Automated builds are verified by all tests and published automatically to **[GitHub Releases](https://github.com/Ujjwal-Devloper-5/LuminaRead/releases/latest)** on every push to `main`:

| Platform | File | Install Notes |
| --- | --- | --- |
| **Linux (x86_64 / ARM64)** | `.AppImage` / `.deb` | Make `.AppImage` executable (`chmod +x *.AppImage`) or install `.deb` on Debian/Ubuntu. |
| **macOS (Apple Silicon & Intel)** | `.dmg` / `.app.tar.gz` | Universal binary. If macOS Gatekeeper warns on unsigned builds, right-click → **Open** or run `xattr -cr /Applications/LuminaRead.app`. |
| **Windows (x64)** | `-setup.exe` | Standard NSIS installer (requires Microsoft Edge WebView2 Runtime, included on Windows 10/11). |
| **Android (Universal)** | `.apk` | Supports arm64, armv7, x86, and x86_64 devices. |
| **iOS & iPadOS (arm64)** | `_unsigned.ipa` | Sideload onto iPhone or iPad using **SideStore**, **AltStore**, **Sideloadly**, or **TrollStore**. |
| **Browser Extension** | `_browser-extension.zip` | Clip articles directly into LuminaRead from Chrome/Chromium browsers. |

Checksums for every release artifact are provided in `SHA256SUMS.txt`.

---

## Google Drive Sync

LuminaRead stores your cloud library directly inside your own **Google Drive** (`/LuminaRead/`):

1. Open **Settings → Integrations → Cloud Sync → Google Drive**.
2. Click **Connect** to complete Google OAuth sign-in in your browser.
3. Choose what to sync (books, progress, annotations, custom fonts).

*(Optional)* To use your own Google Cloud OAuth app branding instead of the built-in PKCE client ID, create an **iOS-type OAuth Client ID** in Google Cloud Console and pass it as `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `apps/readest-app/.env.local` (or as a GitHub Actions Variable/Secret). [sync-oauth-schemes.mjs](./apps/readest-app/scripts/sync-oauth-schemes.mjs) automatically updates all platform URL schemes before building.

---

## Building from Source

### Prerequisites
- **Node.js 24+** & **pnpm 11+**
- **Rust & Cargo** (`stable`)
- Platform SDKs for Tauri v2 (on Linux: `webkit2gtk-4.1`, `gtk3`, `librsvg`, `patchelf`, `clang`, `libappindicator`)

### Local Setup & Build

```bash
git clone --recursive https://github.com/Ujjwal-Devloper-5/LuminaRead.git
cd LuminaRead

cp apps/readest-app/.env.local.example apps/readest-app/.env.local
pnpm install
pnpm --filter @readest/readest-app setup-vendors

# Run lint & tests
pnpm --filter @readest/readest-app lint
pnpm --filter @readest/readest-app test:pr:web:unit

# Start development or compile release binary
pnpm tauri dev
pnpm tauri build
```

For architectural references, see [architecture.md](./apps/readest-app/docs/architecture.md), [code-layout.md](./apps/readest-app/docs/code-layout.md), and [testing.md](./apps/readest-app/docs/testing.md).

---

## License & Credits

LuminaRead is free software licensed under the **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)**.

Built with gratitude upon:
- **[Readest](https://github.com/readest/readest)** — the original open-source e-book reader codebase (AGPL-3.0)
- **[foliate-js](https://github.com/johnfactotum/foliate-js)** (MIT), **[PDF.js](https://github.com/mozilla/pdf.js)** (Apache-2.0), **[Next.js](https://github.com/vercel/next.js)** (MIT), **[Tauri](https://github.com/tauri-apps/tauri)** (MIT / Apache-2.0), and **[daisyUI](https://github.com/saadeghi/daisyui)** (MIT).
