# SKETCH AI ARENA — Draw in the Air. Let AI Guess.

[**Play the live demo**](https://sketch-ai-nine.vercel.app/) · [Automated build and tests](https://github.com/ilyesbc-dev/sketch-ai/actions/workflows/ci.yml)

Play using your mouse or touch, or enable your webcam to try air drawing. The public demo runs the sketch classifier locally and keeps leaderboard scores in your browser.

Built for **Skikda I-Tech Club** university technology exhibition.

Stand 1–2 metres in front of a laptop webcam, raise your index finger to draw in the air with neon light, and watch a **100% local neural network** (pretrained **Quick, Draw! DoodleNet** CNN — 345 classes) guess your sketch in real time!

---

## Brand Palette (Skikda I-Tech Club)
- **Background:** `#0a1121` (Deep Navy)
- **Primary Accent:** `#6a4fe3` (Electric Purple)
- **Secondary Accent:** `#25005e` (Royal Deep Purple)
- **Typography:** `#f1f1f1` (Crisp Off-White)
- **Arcade Highlight:** `#22d3ee` (Neon Cyan)

---

## Architecture
```text
sketch-ai-arena/
├── frontend/
│   ├── public/
│   │   ├── club-logo.png              # Skikda I-Tech Club logo
│   │   ├── wasm/                      # Offline MediaPipe WASM runtime
│   │   └── models/
│   │       ├── hand_landmarker.task   # Local MediaPipe Hand Landmarker (7.8 MB)
│   │       └── doodlenet/             # Local Quick, Draw! TF.js CNN (345 classes)
│   └── src/
│       ├── vision/                    # MediaPipe hand tracking + 5 gesture engine
│       ├── recognition/               # TensorFlow.js sketch classifier (real probabilities)
│       ├── game/                      # 48 verified Quick, Draw! challenges + scoring
│       ├── i18n/                      # English, French, Arabic (full RTL)
│       ├── components/                # Navbar, AnimatedBackground, GestureGuide
│       ├── pages/                     # Welcome, Setup, Game, Results, Leaderboard, Settings
│       └── services/                  # FastAPI client + Web Audio API sound FX
├── backend/
│   ├── app/
│   │   ├── main.py                    # FastAPI server
│   │   ├── routes/leaderboard.py      # /api/leaderboard, /api/scores, /api/stats
│   │   ├── models/schemas.py          # Pydantic schemas
│   │   └── database/db.py             # SQLite persistence
│   └── requirements.txt
└── scripts/                           # Model and asset verification
```

---

## Hand Gestures
| Gesture | Action |
|---|---|
| ☝️ **Index Finger Up** | Draw with your fingertip |
| ✌️ **Two Fingers Up** | Move cursor without drawing |
| ✊ **Closed Fist (Hold)** | Clear canvas (prevents accidental wipes) |
| 👍 **Thumbs Up (Hold)** | Submit sketch to local AI |
| ✋ **Open Palm (Hold)** | Pause / Resume |

*Mouse/touch drawing is also enabled as an instant fallback.*

---

## Game Modes
- **Classic Challenge:** 30s random object across 6 categories (Animals, Food, Vehicles, Tech, Objects, Nature).
- **Free Draw:** Neon colors, adjustable brush size, glow toggle, eraser, undo/redo, instant AI guessing.
- **AI Battle:** Sequential 2-player competition on the exact same challenge with automatic winner comparison.

---

## Running Locally

### 1. Start the Backend (Leaderboard + Stats)
```bash
cd backend
pip install -r requirements.txt
# Linux / macOS (trusted exhibition mode only)
ARENA_SCORE_MODE=exhibition uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
# Windows PowerShell: set $env:ARENA_SCORE_MODE = "exhibition" first,
# then run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

> **Offline-ready after assets are installed:** Both the MediaPipe hand-tracking assets (`hand_landmarker.task` + WASM) and the Quick, Draw! DoodleNet CNN (`model.json`, `group1-shard1of1.bin`, `class_names.txt`) are already bundled locally in `frontend/public/`. The core air-drawing & AI experience works with zero internet connection and zero cloud APIs.


## Public demo deployment

The whole game (hand tracking, drawing, classification and three modes) runs in the browser. Deploy **frontend/** to Vercel as a Vite project. No secrets, billing service or backend is required for gameplay. The public demo saves personal scores in this browser only. These player-reported results are not a trusted global ranking. HTTPS is required for webcam access; mouse/touch is available without a camera.

For a single-origin deployment with the FastAPI read-only API, build the provided Dockerfile; mount a persistent volume at /data if you need stored records. Leave ARENA_SCORE_MODE=readonly. An unknown API path returns 404. The unrestricted delete route has been removed. The local launcher enables exhibition score writes for the loopback server. Do not enable exhibition mode on a public server: scores are calculated on the client and cannot be independently authenticated without server-side inference.

## Verification

```sh
python scripts/check_assets.py
cd frontend && npm ci && npm run build
cd ../backend && python -m pip install -r requirements.txt httpx && python -m unittest discover -s tests -v
```

## Third-party assets

MediaPipe Hand Landmarker, its WASM runtime and the TensorFlow.js Quick, Draw! DoodleNet model were supplied in the original repository. Their exact redistribution licenses, source versions and required notices still need verification before a public redistribution. The project does not claim ownership of the pretrained models. Verify the club's permission to use its logo in a public portfolio as well.
