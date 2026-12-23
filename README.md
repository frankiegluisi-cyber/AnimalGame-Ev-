# Pip & Friends — Toddler-Safe Virtual Pet

A toddler-friendly interactive virtual pet companion with `$0` local-only play, instant pitch-shifted **Parrot Echo**, and optional **Smart AI** conversation + cartoon voice via `server.ts`.

---

## 1. `$0` Local-Only Mode (Zero API Key, Works Offline & Static Hosting)

The app works **100% locally at `$0` cost** with no backend or `GEMINI_API_KEY` required:

- **Parrot Echo (`src/game/voiceMimic.ts`)**: Shared vocal front-end with `150–4000 Hz` bandpass filtering, adaptive noise-floor VAD, species-matched pitch & echo presets (`pip`, `mochi`, `biscuit`, `puddle`, `clover`, `luma`), one-tap silly pitch-hop replay, audio ducking, and amplitude-driven lip-sync.
- **Local Companion (`src/game/localCompanion.ts`)**: Instant G-rated replies + **Free Browser Voice (`$0`)** (`speechSynthesis`).
- **Ironclad Offline & Error Fallback**: If offline, if no backend is running, if `GEMINI_API_KEY` is unset, or if any API request times out (`3.5s` `AbortController`) or returns non-2xx, the client silently falls back to `localCompanion.ts` + Free Browser Voice (`$0`) with zero error popups or dead silence.

To build and serve static files only:

```bash
npm ci
npm run build
# Serve dist/ via Firebase Hosting or any static host
```

---

## 2. Parent Controls (5-Second Gear Hold)

Hold the top-right **Settings (gear)** button for **5 seconds** to open **Parent & Dev Controls** (persisted under `evie_pip_virtual_pet_save_v1` via `migratePetSaveState`):

- **AI Brain Tier**:
  - `Off — Free Local $0`
  - `Smart Lite — gemini-3.5-flash-lite` (default when online)
  - `Full Flash — gemini-3.8-flash`
- **Pet Voice Mode**:
  - `Free Browser Voice $0` (default)
  - `Cartoon AI Voice — gemini-3.8-flash-lite-tts`
- **Daily AI Call Cap**: `50` | `100` (default) | `200` with automatic local `YYYY-MM-DD` rollover, live `Today: X / cap` counter, and **Reset Today's Counter**.

---

## 3. Deploying `server.ts` on Cloud Run (With `GEMINI_API_KEY` Secret)

`GEMINI_API_KEY` is **server-only** and must NEVER be placed in `VITE_*` variables or client bundles.

```bash
# 1. Create/store secret in Google Cloud Secret Manager
printf '%s' "YOUR_GEMINI_API_KEY" | gcloud secrets create GEMINI_API_KEY --data-file=-

# 2. Build & deploy server.ts to Cloud Run
gcloud run deploy animalgame-api \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest" \
  --set-env-vars="NODE_ENV=production"
```

---

## 4. Optional Firebase Hosting `/api/**` Rewrite

To serve the static `dist/` bundle on Firebase Hosting while proxying `/api/**` to your Cloud Run `server.ts` service, add a `/api/**` rewrite **above** the `** -> /index.html` fallback in `firebase.json`:

```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "/api/**",
        "run": {
          "serviceId": "animalgame-api",
          "region": "us-central1"
        }
      },
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

---

## 5. Development & Verification

```bash
npm ci
npm run dev                        # Starts Express + Vite dev server on http://localhost:3000
npx tsc --noEmit                   # TypeScript check
npx tsx --test src/game/*.test.ts  # Unit tests
npm run build                      # Production Vite bundle -> dist/
```
