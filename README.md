# LeTour Guide

Real-time, channel-based live audio broadcast and listening web app built with Astro, React, and WebSockets.

## Project Purpose

LeTour Guide provides two primary experiences:

- **Broadcast:** A tour guide streams live microphone audio to a selected channel.
- **Listen:** Guests choose a channel and hear its live stream.

The server enforces a per-channel lock so only one broadcaster can transmit to a channel at a time.

## Current Status

- Real-time audio transport uses WebSocket upgrades at `GET /api/server`.
- Channel locking and inactivity handling are implemented server-side.
- The `/broadcast` page is passcode-gated.
- The passcode protects access to the broadcast interface only. Direct WebSocket connections are not authenticated by this page gate.
- Production container and deployment files may need reconciliation with the current Astro server entry point.

## Broadcast Page Passcode

The broadcast page submits the passcode in a same-origin JSON `POST` request to `/api/broadcast-auth`; the passcode is not placed in the URL. The server verifies it against a scrypt hash and, on success, sets a signed, HTTP-only session cookie that expires after approximately one hour.

The app requires these server-side environment variables in **both local development and Azure**:

| Setting | Purpose |
| --- | --- |
| `SITE_ORIGIN` | Exact public origin, without a trailing slash |
| `BROADCAST_SESSION_SECRET` | Random secret used to sign session cookies |
| `BROADCAST_PASSCODE_HASH` | Scrypt hash of the passcode |

### Local development

Set the variables in the same terminal session where you start Astro. For the default local URL, use `http://localhost:4321`:

```bash
export SITE_ORIGIN="http://localhost:4321"
export BROADCAST_SESSION_SECRET="<your-random-secret>"
export BROADCAST_PASSCODE_HASH="<your-generated-scrypt-hash>"
npm run dev
```

Open the app using exactly `http://localhost:4321`. If you use a different hostname, scheme, or port (for example, `127.0.0.1`), set `SITE_ORIGIN` to that exact origin instead.

### Azure App Service

In Azure, open **Settings → Environment Variables** and add the same three settings. For `SITE_ORIGIN`, use the exact public HTTPS origin, for example `https://your-app.azurewebsites.net`, with no trailing slash. Save the settings and restart the app if Azure does not restart it automatically.

### Generate the passcode hash

From an interactive terminal at the project root, run:

```bash
node tools/generate-broadcast-passcode-hash.mjs
```

Enter the passcode at the hidden prompt. The script prints a `BROADCAST_PASSCODE_HASH=...` line. Set the environment variable name to `BROADCAST_PASSCODE_HASH` and its value to the portion after `=`. The generator does not edit source files or update Azure settings.

The hash uses scrypt with a random salt. Running the generator again produces a different hash, even for the same passcode; update the environment variable to activate the new hash.

### Generate the session secret

Generate a random secret in a trusted terminal:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set the result as `BROADCAST_SESSION_SECRET`. Changing this secret invalidates existing broadcast sessions, so users will need to enter the passcode again.

Keep these settings out of source control and do not use `PUBLIC_` prefixes. Use a long, unique passphrase; hashing does not make a short PIN resistant to guessing.

### Security boundary

The passcode gate controls whether the broadcast interface is rendered. It does **not** prevent someone from connecting directly to `/api/server` as a broadcaster. Protecting the WebSocket endpoint itself requires separate server-side authorization.

## High-Level Architecture

1. A broadcaster joins a channel with role `broadcaster`.
2. A listener joins a channel with role `listener`.
3. The server grants one broadcaster lock per channel.
4. The broadcaster captures microphone audio in an AudioWorklet and sends binary frames.
5. The server relays audio frames to listeners in the same channel.
6. Heartbeats and inactivity timers release stale locks and clean up inactive listeners.

## Quick Start

```bash
git clone https://github.com/AvantelWulf/letour-guide-2026
cd letour-guide-2026
npm install
npm run dev
```

Local development URL: `http://localhost:4321`

## Available Scripts

- `npm run dev`: Start the Astro development server.
- `npm run build`: Build production output.
- `npm run preview`: Preview the built app.
- `npm run astro`: Run the Astro CLI.
- `npm run start`: Start the built Astro server from `./dist/server/entry.mjs`.

## Broadcast Locking

Per channel, only one broadcaster can hold the lock.

- `lock_granted`: Broadcaster may transmit.
- `lock_denied`: Another broadcaster owns the channel lock.
- `lock_owner`: Reports the current lock owner.
- `lock_released`: Lock was released due to disconnect or inactivity.

Current timeouts:

- Broadcaster inactivity: `10000 ms`
- Listener inactivity: `30000 ms`
- Listener cleanup scan interval: `5000 ms`

## Audio Frame Format

Broadcaster binary payload:

- First 4 bytes: `Uint32` sample rate, little-endian.
- Remaining bytes: `Float32Array` PCM samples.

The listener decodes the frame, resamples if needed, and plays it through Web Audio.

## Manual Verification

### Browser audio test

1. Set the passcode environment variables described above.
2. Start the app with `npm run dev`.
3. Open `/broadcast` in one tab and `/listen` in another.
4. Select the same channel in both tabs.
5. Start the microphone and confirm the listener receives audio.

### Lock logic test

Run:

```bash
npm run dev
node tools/test-lock.js ws://localhost:4321/api/server
```

Expected behavior:

- Client A acquires the lock.
- Client B is denied while A owns it.
- After the inactivity timeout, the lock is released.
- Client B can then acquire it.

## If hosting on CS Lab

For cs-lab style manual deployment, prior team process was:

1. Bump version in environment/config as needed.
2. Create a new `public_html` version folder (example: `v0.04`).
3. Copy `dist/`, `public/`, `package.json`, and `package-lock.json`.

## Known Gaps and Risks

1. Security: the page passcode does not authorize or block direct broadcaster connections to the WebSocket endpoint.
2. Monitoring: no logging aggregation, health checks, or alerting.
3. Testing: no automated test suite for websocket protocol/audio flow.

## Recommended Next Steps

1. Add broadcaster authentication/authorization to the WebSocket endpoint.
2. Add observability basics such as structured logs, a health endpoint, and uptime checks.

## Troubleshooting

- **Microphone does not start:** Check browser microphone permissions and use HTTPS or localhost.
- **Listener receives no audio:** Confirm both clients use the same channel, the broadcaster has the lock, and browser autoplay is permitted.
- **Lock does not transfer:** Check connection state and allow at least 10 seconds for the inactivity timeout.
- **Connected-user count looks wrong:** Refresh channel subscriptions and check for stale connections.
- **Passcode verification fails:** Confirm `SITE_ORIGIN` exactly matches the origin used in the browser and that `BROADCAST_PASSCODE_HASH` and `BROADCAST_SESSION_SECRET` are set in the environment.
