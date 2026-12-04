# Security Policy

## Threat Model

### Overview

LuminaRead is a cross-platform e-reader (Linux, macOS, Windows, Android, iOS/iPadOS, Web) built on Next.js and Tauri. It processes user-supplied ebook files, optionally syncs library data to Google Drive via PKCE OAuth, integrates with external services (OPDS catalogs, KOReader, dictionaries), and stores local app state.

### Attack Surfaces & Mitigations

1. **Ebook File Parsing & Embedded HTML/JS:** Book content renders inside sandboxed contexts with script restrictions; path traversal checks (`resolve_request` / `ensure_path_allowed`) guard local storage writes.
2. **Google Drive Sync & Credentials:** OAuth uses PKCE over HTTPS/TLS (`com.googleusercontent.apps.<id>`) with tokens persisted in the OS secure keychain/keyring rather than plain files.
3. **OPDS / Web Clipping:** External fetches validate URL schemes (`http`/`https`) and block private-network redirect SSRF targets.
4. **Desktop Native Code (Tauri):** Capabilities restrict exposed IPC commands and filesystem access stays scoped to LuminaRead directories.

## Supported Versions

Security fixes are shipped continuously on `main` and the latest release:

| Version | Supported |
| --- | --- |
| 0.12.x (`main`) | :white_check_mark: |
| Older versions | :x: |

## Reporting a Vulnerability

Please report suspected security vulnerabilities **privately** rather than opening a public GitHub issue:

- <https://github.com/Ujjwal-Devloper-5/LuminaRead/security/advisories/new>

Include a clear description, affected platform/version, reproduction steps, and any suggested fix.
