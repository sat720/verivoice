# VeriVoice — Voice-First Loan Field Verification (CPV / FI)(demo link at line 3)

**Updated Demo Video Link:** [Watch Working Demo](https://drive.google.com/file/d/1_gwdY483QpqZi26-ni2_s4eD3PWPi4oO/view)  
**(Note: Our originally submitted YouTube link was unexpectedly flagged by YouTube's automated filter after submission; appeal is in progress.)**


**Hackathon:** Scaler × Wispr Flow *"India Runs on Voice"* (Round 2 Prototype)  
**Theme Track:** Livelihoods & Small Business  

**VeriVoice** replaces manual phone-call dictation and clunky English-heavy mobile forms for Indian bank loan field verification (Contact Point Verification / Field Investigation) agencies with a **voice-first web application**. Field executives speak naturally in **English, Telugu, Hindi, Tenglish, or Hinglish**—including fillers and mid-sentence self-corrections—and VeriVoice automatically cleans, translates, and structures those observations into formal, bank-ready English synced live to the agency Manager's dashboard.

---

> ### Note for Round 2 Judges (Zero-Key Docker Boot vs. Live Gemini Demo)
> - **In our Round 2 YouTube Demo Video (and optional hosted Vercel link):** We demonstrate **`Gemini AI`** mode (`GEMINI_API_KEY` configured as a private server environment variable) processing live raw multilingual voice recordings (`MediaRecorder` audio) directly.
> - **When Judges Run `docker compose up --build` (Zero `.env` / Zero API Keys):** The container starts cleanly on **[http://localhost:3000](http://localhost:3000)** with **no `.env` file and no secret keys**. Because `GEMINI_API_KEY` is omitted, VeriVoice automatically activates our built-in offline **`Local Engine`** (`server/services/localVoiceEngine.js`) so every workflow works out of the box, while the top-bar switcher transparently displays **`Local Engine`** | **`Gemini AI (Key Not Set)`** (clicking `Gemini AI (Key Not Set)` shows a non-blocking message rather than crashing or blocking the user).
> - **Interactive Mode Switcher:** Even when `GEMINI_API_KEY` is configured, users can switch live between **`Gemini AI`** and **`Local Engine`** in the top navbar to compare or demonstrate offline fallback behavior.
> - **Prototype Language Scope vs. Auto-Detect:** With **Auto-Detect** enabled (`Gemini AI` mode), VeriVoice can detect and process *any* spoken Indian language or code-mixed speech automatically. For this Round 2 prototype and demo, we intentionally kept a focused set of **3 primary languages** (`English`, `Telugu / Tenglish`, and `Hindi / Hinglish`) for the offline mic hints, deterministic local vocabulary, and 3 one-click Sample Voice presets.

---

## 1. The Real-World Problem vs. Voice-First Solution

### Current Manual Workflow (Broken & Slow)
1. Banks (`HDFC Bank`, `SBI`, `ICICI Bank`, `Axis Bank`) email loan verification applications to local CPV agencies.
2. Agency managers copy-paste applicant details into separate per-bank Excel sheets and manually assign cases by locality.
3. Field executives visit sites and **call backend operators by phone** to dictate observations line by line while someone types into Excel.
4. Past English-heavy mobile apps failed because typing and navigating dropdowns on the road slowed executives down.

### How VeriVoice Solves It
- **Zero-Friction Voice Input:** Field executives tap **Tap to Speak** and narrate naturally in English, Telugu, Hindi, Tenglish, or Hinglish (auto-detected by default).
- **Hidden Internal Capture:** Messy raw speech stays out of the executive's way behind a collapsed **`Show raw capture (internal)`** toggle (with Unicode Telugu/Hindi automatically transliterated into readable Romanized Tenglish/Hinglish letters).
- **Wispr-Style Cleanup & Translation:** Strips fillers (*"um", "uh", "like"*), resolves real-time self-corrections (*"met wife, sorry met husband Rajesh"* → keeps **only** husband Rajesh; *"rented house no wait own house"* → **self-owned residence**), translates regional speech into formal bank English, and **suggests** a verification status (`Positive`, `Negative`, or `Refer to Credit`) for the executive to review or adjust.
- **Manager Inspection & 1-Click Export:** Findings sync immediately to the Manager Dashboard with locality **Auto-Assign**, a wide 2-column **Inspect** workspace (for manual executive reassignment, status review, editing findings, and viewing recorded phonetic speech), and 1-click daily CSV export.

---

## 2. How to Run (Docker — Zero Keys Required)

Clone the repository and start everything in **one command** with **no `.env` file and no API keys**:

```bash
git clone https://github.com/sat720/verivoice.git
cd verivoice
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)** in Chrome/Edge (or any modern browser).

### Optional: Enable Live Gemini AI Mode Locally
If you want to test `Gemini AI` mode locally with your own key:
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Add your Google AI Studio key inside `.env`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. Run `docker compose up --build` (or `npm start`) — the app automatically detects `GEMINI_API_KEY` and unlocks the **`Gemini AI`** mode toggle.

### Local Development (Without Docker)
```bash
npm install
npm run build
npm start
# Open http://localhost:3000
```

Run automated tests:
```bash
npm run test:store
npm run test:api
```

### Deploy on Vercel
This repository includes [vercel.json](vercel.json) and serverless API handler [api/index.js](api/index.js) out of the box:
1. Import `https://github.com/sat720/verivoice` in Vercel (Framework Preset: **Vite**).
2. *(Optional)* Add `GEMINI_API_KEY` under **Project Settings → Environment Variables** to enable live Gemini AI mode on the deployed link (leave blank for Local Engine mode).
3. Click **Deploy** — Vercel builds `dist/` and serves all `/api/*` endpoints via `/api/index.js` using ephemeral `/tmp` JSON seeding.
4. Vercel deployed link: https://verivoice-nine.vercel.app/
---

## 3. Judge Walkthrough (2-Minute Test Flow)

1. **Direct Role Login (Screen 1):** Click **Login as Backend Manager** (no password required).
2. **Manager Dashboard (Screen 2):**
   - View **12 realistic Hyderabad loan cases** across `HDFC Bank`, `SBI`, `ICICI Bank`, and `Axis Bank` (3 already verified, 6 pending assigned, 3 unassigned).
   - Click **Auto-Assign by Area (3)** → automatically routes `Kondapur`, `Secunderabad`, and `Bachupally` cases to `Ravi Kumar`, `Kiran Reddy`, and `Suresh Babu`.
   - Click **Inspect** on any case to open the 2-column workspace: view recorded phonetic voice capture, manually reassign the executive, edit findings, or update status.
3. **Switch to Field Executive:** Click **Switch Role** → pick **Ravi Kumar (`Madhapur, Hitech City, Kondapur`)**. Strict RBAC ensures Ravi sees only his assigned cases.
4. **Voice Verification (Screen 3):**
   - Open `CPV-2026-1010` (**Verify / Open**).
   - Tap **Tap to Speak** in Chrome/Edge, **OR** click any of the **3 Sample Voice** presets (*English Self-Correction*, *Telugu / Tenglish*, *Negative / Refer Case*), **OR** toggle **Type / Paste Voice Note** in browsers without Web Speech support.
   - Review **Clean Findings Preview**, inspect **Show raw capture (internal)** if desired, adjust the **Suggested Status** pill (`Positive` / `Negative` / `Refer to Credit`), and tap **Confirm & Submit Findings**.
5. **Live Sync & CSV Export:** Click **Switch Role** → **Backend Manager**, inspect the updated case, and click **Export Daily Report (CSV)** to download the Excel-ready report.

---

## 4. Architecture & REST API

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Lucide icons (`src/`)
- **Backend:** Node.js 20 + Express serving static SPA (`dist/`) + REST API on port `3000` (`server/`, plus `api/index.js` for Vercel serverless)
- **Dual-Mode Voice Engine:**
  - `server/services/voiceProcessor.js`: Orchestrates `gemini-3.1-flash-lite` (with automatic model fallback and `Local Engine` safety fallback) when `GEMINI_API_KEY` is present and selected.
  - `server/services/localVoiceEngine.js`: 100% offline deterministic engine handling language auto-detection, Telugu/Hindi → Romanized transliteration, filler removal, self-correction resolution, regional CPV translation, and status suggestion.
- **Persistence:** Atomic JSON storage (`/app/data/applications.json` in Docker, `./data/applications.json` locally, `/tmp/verivoice-data/applications.json` on Vercel), seeded from `server/data/seed.js`.

| Method & Endpoint | Purpose |
| :--- | :--- |
| `GET /api/health` | Health status, `geminiConfigured` flag, active `engineMode`, and case counts |
| `GET /api/executives` | Lists the 3 Hyderabad field executives and operating areas/pincodes |
| `GET /api/applications` | Lists applications with optional `executiveId`, `bankName`, `status`, `area`, `q` filters |
| `POST /api/applications/auto-assign` | Assigns unassigned cases to executives by area/pincode |
| `PATCH /api/applications/:id` | Saves reviewed formal findings, status, raw capture, or manual executive reassignment |
| `POST /api/voice/process` | Cleans, resolves corrections, translates, and structures voice input (`local` \| `gemini`) |

---

## 5. Round 3 / Production Roadmap

The following enterprise features are intentionally scoped out of the Round 2 prototype and planned for Round 3 production rollout:

1. **Automated Bank Email Ingestion:** IMAP / Gmail / Outlook API parsers that automatically extract loan applicant packets from bank emails into the unified CPV queue.
2. **Live Google Maps & Proximity Routing:** Real-time geospatial dispatch and route optimization for field executives based on live GPS location and traffic.
3. **Geo-Tagged Site Evidence:** Tamper-proof site photographs stamped with GPS coordinates, compass bearing, and server-verified timestamps.
4. **Enterprise Multi-Agency Auth & Audit Logs:** Role-based authentication, multi-tenant agency isolation, and immutable compliance audit trails.
5. **Bank-Specific Report Templates & Dispatch:** Custom bank-formatted Excel/PDF CPV templates with automated WhatsApp and email dispatch.
