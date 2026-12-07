<div align="center">

<img src="./data/screenshots/luminaread-hero.jpg" alt="LuminaRead — Read Everywhere. Sync to Your Drive." width="100%" />

<br />
<br />

<p>
  <strong>Privacy-first, cross-platform e-book reader built with Next.js 16, Tauri v2, and direct Google Drive PKCE sync.</strong>
</p>

<p>
  <a href="https://github.com/Ujjwal-Devloper-5/LuminaRead/actions/workflows/ci-cd.yml"><img src="https://github.com/Ujjwal-Devloper-5/LuminaRead/actions/workflows/ci-cd.yml/badge.svg" alt="LuminaRead CI/CD" /></a>
  <a href="https://github.com/Ujjwal-Devloper-5/LuminaRead/releases/latest"><img src="https://img.shields.io/github/v/release/Ujjwal-Devloper-5/LuminaRead?label=release&style=flat-square&color=d99b26&labelColor=1d1e54" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/sync-Google%20Drive%20PKCE-1d1e54?style=flat-square&logo=googledrive&logoColor=white" alt="Google Drive PKCE Sync" />
  <img src="https://img.shields.io/badge/platforms-Linux%20%C2%B7%20macOS%20%C2%B7%20Windows%20%C2%B7%20Android%20%C2%B7%20iOS-1d1e54?style=flat-square" alt="Cross-Platform" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-1d1e54?style=flat-square" alt="AGPL-3.0 License" /></a>
</p>

<p>
  <a href="#highlights">Highlights</a> &nbsp;&middot;&nbsp;
  <a href="#interface">Interface</a> &nbsp;&middot;&nbsp;
  <a href="#downloads">Downloads</a> &nbsp;&middot;&nbsp;
  <a href="#google-drive-sync">Google Drive Sync</a> &nbsp;&middot;&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;&middot;&nbsp;
  <a href="#build--verify">Build &amp; Verify</a>
</p>

</div>

---

## Highlights

- **Zero-Telemetry Self-Hosted Core** — Built with `NEXT_PUBLIC_SELF_HOSTED=true` so analytics, paywalls, and third-party account relays stay disabled unless you explicitly configure them. Your books and annotations remain yours.
- **Direct Google Drive Vault** — Connects via OAuth 2.0 PKCE directly from your device (`NEXT_PUBLIC_ENABLED_CLOUD_PROVIDERS=gdrive`). Library files, covers, reading progress, highlights, notes, custom fonts, and reading statistics sync to `/LuminaRead/` in your Google Drive with no intermediary server.
- **Universal Document Engine** — Powered by `foliate-js` and PDF.js with full support for **EPUB, MOBI, KF8 (AZW3), FB2, CBZ, TXT, and PDF**, including scrolled/paginated modes, two-page spreads, realistic page curl/flip animations, custom CSS, and side-by-side split-screen reading.
- **Deep Research & Read-Aloud Tools** — Full-text search, spoiler-free X-Ray character and term indexing, inline Dictionary and Wikipedia lookup, DeepL translation, Anki vocabulary export, margin notebooks, and background Text-to-Speech (TTS) with synchronized word highlighting.
- **Automated Cross-Platform CI/CD** — Every verified push on `main` runs TypeScript, Biome, Vitest, and Cargo unit tests before building installers for Linux, macOS, Windows, Android, iOS/iPadOS, and Chromium browsers.

---

## Interface

<table width="100%">
  <tr>
    <td width="50%" align="center">
      <img src="./data/screenshots/dark_mode.png" alt="Adaptive Dark Mode and Parallel Split-Screen Reading" width="100%" />
      <br />
      <strong>Split-Screen &amp; Adaptive Dark Mode</strong>
      <br />
      <sub>Compare two texts side by side with resizable dividers and distraction-free palettes.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./data/screenshots/annotations.png" alt="Highlights, Bookmarks, and Margin Notes" width="100%" />
      <br />
      <strong>Highlights, Bookmarks &amp; Notes</strong>
      <br />
      <sub>Multi-color highlights, excerpts, and organized annotations synced across devices.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./data/screenshots/theming_dark_mode.png" alt="Typography and Custom Reader Themes" width="100%" />
      <br />
      <strong>Typographic Control &amp; Themes</strong>
      <br />
      <sub>Custom fonts, margins, line spacing, optical palettes, and user stylesheets.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./data/screenshots/tts_speak_aloud.png" alt="Text-to-Speech Read-Aloud with Highlighting" width="100%" />
      <br />
      <strong>Neural Read-Aloud (TTS)</strong>
      <br />
      <sub>Word-level synchronized narration with voice filtering and background playback.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./data/screenshots/deepl.png" alt="Inline DeepL Passage Translation" width="100%" />
      <br />
      <strong>Inline DeepL Translation</strong>
      <br />
      <sub>Instant passage translation for foreign-language literature and technical reading.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./data/screenshots/footnote_popover.png" alt="Academic Footnote Popovers" width="100%" />
      <br />
      <strong>Instant Footnotes &amp; Popovers</strong>
      <br />
      <sub>Read citations and cross-references inline without losing your place.</sub>
    </td>
  </tr>
</table>

<details>
  <summary>View vertical typography &amp; inline Wikipedia research panel</summary>
  <br />
  <div align="center">
    <img src="./data/screenshots/wikipedia_vertical.png" alt="Vertical Typography and Wikipedia Lookup" width="85%" />
  </div>
</details>

---

## Downloads

Pre-built artifacts are published automatically to **[GitHub Releases](https://github.com/Ujjwal-Devloper-5/LuminaRead/releases/latest)** after all CI test suites pass:

| Platform | Architecture | Artifact Format | Notes |
| :--- | :--- | :--- | :--- |
| **Linux** | `x86_64`, `aarch64` | `.AppImage`, `.deb` | CEF-backed Tauri bundle with staged NSS and speech libraries |
| **macOS** | Universal (`Apple Silicon` + `Intel`) | `.dmg`, `.app.tar.gz` | Native universal `.app` bundle |
| **Windows** | `x64` | `-setup.exe` | NSIS installer (`x86_64-pc-windows-msvc`) |
| **Android** | Universal (`arm64`, `armv7`, `x86`, `x86_64`) | `.apk` | Unified APK with adaptive monochrome icon (`com.luminaread.app`) |
| **iOS &amp; iPadOS** | `arm64` | `_unsigned.ipa` | Sideloadable IPA for iPhone and iPad |
| **Browser Extension** | Chromium / Web | `_browser-extension.zip` | Save web articles directly into your library |

Every release includes `SHA256SUMS.txt` so you can verify artifact integrity before installation:

```bash
sha256sum -c SHA256SUMS.txt --ignore-missing
```

<details>
  <summary>Platform installation &amp; sideloading notes (Linux, macOS, iOS/iPadOS)</summary>

- **Linux AppImage / Debian**:
  ```bash
  # Portable AppImage
  chmod +x LuminaRead_*_linux_*.AppImage
  ./LuminaRead_*_linux_*.AppImage

  # Debian / Ubuntu package
  sudo dpkg -i LuminaRead_*_linux_*.deb
  ```
- **macOS (Unsigned builds)**: If Gatekeeper flags a release built without an Apple Developer ID certificate, clear the quarantine attribute after moving `LuminaRead.app` to `/Applications`:
  ```bash
  xattr -cr /Applications/LuminaRead.app
  ```
- **iOS &amp; iPadOS (`_unsigned.ipa`)**: Install onto iPhone or iPad using **AltStore**, **SideStore**, **Sideloadly**, or **TrollStore**. Once installed, sign in under `Settings -> Integrations -> Google Drive` to sync your library automatically.

</details>

---

## Google Drive Sync

LuminaRead ships configured for **Google Drive-only cloud sync** out of the box using OAuth 2.0 with PKCE:

1. Open **LuminaRead** on desktop or mobile.
2. Navigate to **Settings -> Integrations -> Google Drive**.
3. Sign in with your Google account — your library and reading state sync directly into the `/LuminaRead/` folder in your Google Drive.

### Using Your Own Google Cloud OAuth Client (Optional)

All environment variables are documented in [`apps/luminaread-app/.env.local.example`](./apps/luminaread-app/.env.local.example) and supported in both local builds and GitHub Actions (`vars.*` / `secrets.*`):

| Variable | Default in CI/CD | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SELF_HOSTED` | `true` | Unlocks local and cloud sync without account paywalls |
| `NEXT_PUBLIC_ENABLED_CLOUD_PROVIDERS` | `gdrive` | Restricts active sync UI to Google Drive |
| `NEXT_PUBLIC_SYNC_FOLDER_NAME` | `LuminaRead` | Destination root folder in Google Drive |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | *(optional)* | Custom Google iOS-type OAuth Client ID (Desktop/Android/iOS PKCE) |
| `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID` | *(optional)* | Custom Google Web OAuth Client ID (for self-hosted web deployments) |

Whenever `NEXT_PUBLIC_GOOGLE_CLIENT_ID` changes, [`scripts/sync-oauth-schemes.mjs`](./apps/luminaread-app/scripts/sync-oauth-schemes.mjs) automatically updates the native deep-link URL schemes for Android, macOS, iOS, and desktop Tauri targets before building.

---

## Architecture

```mermaid
flowchart LR
  UI["Next.js 16 Frontend<br/>React 19 · Tailwind · Zustand"] --> ENGINE["Document Engine<br/>foliate-js · PDF.js · Read-Aloud TTS"]
  UI --> BRIDGE["Tauri v2 Rust Core<br/>IPC · Native Menus · File Open · OAuth Callback"]
  BRIDGE --> PLATFORMS["Native Targets<br/>Linux · macOS · Windows · Android · iOS"]
  UI --> SYNC["Sync Engine<br/>OAuth 2.0 PKCE · Delta Metadata &amp; Covers"]
  SYNC --> GDRIVE[("Personal Google Drive<br/>/LuminaRead/")]
```

| Layer | Technology | Location |
| :--- | :--- | :--- |
| Frontend Application | Next.js 16, React 19, TypeScript, Tailwind CSS | [`apps/luminaread-app/`](./apps/luminaread-app/) |
| Native Runtime &amp; Plugins | Tauri v2, Rust, CEF (Linux), WebKit (Apple), Android NDK | [`apps/luminaread-app/src-tauri/`](./apps/luminaread-app/src-tauri/) |
| Rendering Core | `foliate-js`, PDF.js, SimpleCC (Traditional/Simplified) | [`packages/foliate-js/`](./packages/foliate-js/) |
| CI/CD Release Pipeline | GitHub Actions 6-platform matrix &amp; verification gate | [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml) |
| Technical Deep-Dives | Architecture, code layout, and test harness guides | [`architecture.md`](./apps/luminaread-app/docs/architecture.md) · [`code-layout.md`](./apps/luminaread-app/docs/code-layout.md) · [`testing.md`](./apps/luminaread-app/docs/testing.md) |

---

## Build & Verify

### Prerequisites

- **Node.js** `>= 24` and **pnpm** `11.x`
- **Rust** (`stable`) and [Tauri v2 OS dependencies](https://v2.tauri.app/start/prerequisites/)
- *(Mobile only)* Android SDK + NDK `28.2.13676358` for Android, Xcode on macOS for iOS/iPadOS

### Local Setup &amp; Development

```bash
git clone --recursive https://github.com/Ujjwal-Devloper-5/LuminaRead.git
cd LuminaRead

cp apps/luminaread-app/.env.local.example apps/luminaread-app/.env.local
pnpm install
pnpm --filter @luminaread/app setup-vendors
pnpm --filter @luminaread/app exec node scripts/sync-oauth-schemes.mjs
```

```bash
# Desktop development app
pnpm tauri dev

# Web development server only
pnpm dev-web

# Production desktop installer build
pnpm tauri build
```

### Verification Suite

Run the full CI verification checks locally before pushing:

```bash
pnpm --filter @luminaread/app lint
pnpm --filter @luminaread/app test:pr:web:unit
pnpm --filter @luminaread/app test:extension
cd apps/luminaread-app/src-tauri && cargo fmt --check && cargo test -p LuminaRead --lib
```

---

## License & Attribution

LuminaRead is free software licensed under the **[GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE)**.

Originally forked from **[Readest](https://github.com/readest/readest)** and built on the **[foliate-js](https://github.com/johnfactotum/foliate-js)** rendering engine — adapted for self-hosted, Google Drive-native cross-platform synchronization and clean local ownership.

See [Contributing Guidelines](./CONTRIBUTING.md), [Code of Conduct](./CODE_OF_CONDUCT.md), and [Security Policy](./SECURITY.md).
