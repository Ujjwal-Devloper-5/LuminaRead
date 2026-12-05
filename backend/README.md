# LuminaRead Self-Hosted Backend (Invite-Only · K3s / Cloud / Docker)

LuminaRead supports **two modes** cleanly from the exact same codebase:

1. **Public Standalone Mode (Default)** — Zero backend required. Anyone using the public GitHub release binaries syncs books, progress, highlights, custom fonts, **app settings**, and **reading statistics** directly with Google Drive, WebDAV, S3/R2, OneDrive, or iCloud.
2. **Private Invite-Only Backend (Your Own Server)** — Runs inside **K3s** (on a local KVM/QEMU VM, AWS EC2/Lightsail, or Azure VM) or Docker Compose. Public registration is locked down (`DISABLE_SIGNUP=true` + Postgres email allowlist trigger) so **only you and invited users** can sign in.

---

## Architecture (All 6 Pods in ~2 GB RAM)

| Component | Role | Internal K8s Service |
| :--- | :--- | :--- |
| **`luminaread-server`** | Next.js standalone backend (`/api/*`, Web PWA, `/api/server-info`) | `luminaread-server:3000` |
| **`db`** | Supabase Postgres 15 + RLS + 37 migrations + `invited_emails` trigger | `db:5432` |
| **`gotrue`** | Supabase Auth (`DISABLE_SIGNUP=true`, `luminaread://auth-callback`) | `auth:9999` |
| **`postgrest`** | Postgres REST gateway (`/rest/v1`) | `rest:3000` |
| **`kong`** | Supabase API gateway (`/auth/v1/*`, `/rest/v1/*`) | `kong:8000` |
| **`minio`** | S3-compatible book & asset storage (swappable for AWS S3 / R2) | `minio:9000` |

Everything sits behind a single HTTPS origin (`luminaread-ingress`), routing:
- `/auth/v1`, `/rest/v1` → `kong:8000`
- `/luminaread-files` → `minio:9000`
- `/` → `luminaread-server:3000`

---

## Quick Start: Local VM + K3s (`overlays/local-vm`)

1. Generate cryptographic secrets & HS256 JWTs (`ANON_KEY` + `SERVICE_ROLE_KEY`):
   ```bash
   ./backend/scripts/generate-secrets.sh https://books.yourdomain.com
   ```
2. Deploy into K3s (builds ConfigMaps from `docker/volumes/`, applies `local-vm` overlay, runs Postgres migrations, and installs the `invited_emails` trigger):
   ```bash
   ./backend/scripts/deploy-k3s.sh local-vm https://books.yourdomain.com
   ```
3. Add yourself & selected friends (the ONLY accounts allowed to log in):
   ```bash
   ./backend/scripts/invite-user.sh you@example.com
   ./backend/scripts/invite-user.sh friend@example.com
   ```
4. Expose securely:
   - **Tailscale:** Point your Tailscale Funnel or MagicDNS HTTPS proxy to `luminaread-ingress` (`80`/`443`).
   - **Cloudflare Tunnel (no router port forwarding):** Create `cloudflared-token` Secret and apply [`backend/k3s/overlays/local-vm/cloudflared.example.yaml`](./k3s/overlays/local-vm/cloudflared.example.yaml), routing `https://books.yourdomain.com` → `http://luminaread-ingress` (Traefik service in `kube-system`).

---

## Deploying to AWS or Azure 24/7 (`overlays/cloud`)

Instead of high-overhead managed K8s clusters (like EKS/AKS), run the exact same K3s script on a single **4 GiB RAM VM** (`t4g.medium` on AWS or `Standard_B2ats_v2` on Azure):

```bash
curl -sfL https://get.k3s.io | sh -
./backend/scripts/deploy-k3s.sh cloud https://books.yourdomain.com
```

Update `backend/k3s/overlays/cloud/ingress-patch.yaml` with your domain and cert-manager TLS issuer, or keep Cloudflare Tunnel in front.

---

## Connecting Clients to Your Private Server

In any LuminaRead desktop, mobile, or web app:
1. Open **Settings → Integrations → Cloud Sync → Self-Hosted Server**.
2. Enter `https://books.yourdomain.com` and click **Connect Server**.
3. LuminaRead fetches `/api/server-info` cleanly, unlocks **Sign In** and **LuminaRead Cloud**, and keeps working offline between syncs.

Click **Disconnect** anytime to return a device to zero-backend standalone mode.
