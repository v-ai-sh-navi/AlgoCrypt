# AlgoCrypt
React/Vite + FastAPI prototype: Groq-assisted API code generation, restricted code runner, Delta Exchange India market/account integration, TradeGuard previews, explicit approval, and audit trail.

## Run locally
Backend (Python 3.11+):
```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env; never commit secrets.
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Frontend (Node 20+, second terminal):
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 and API docs at http://127.0.0.1:8000/docs.

## Configuration
See backend/.env.example. Groq is optional; fallback generates a clearly labelled deterministic public-ticker template. Delta public market data needs no key. Authenticated endpoints require Delta credentials and the backend's public IP must be whitelisted.

## Safety and deployment
Live order submission is OFF by default. Enable only deliberately with ENABLE_LIVE_TRADING=true. Start with demo/testnet where possible. The runner uses a restricted subprocess, import allowlist and timeout, but is not a hardened hostile-code sandbox. Never expose it publicly without container/OS isolation.
Frontend can deploy to Vercel; backend can deploy to Render free tier. Render free services sleep and do not guarantee a fixed outbound IP, so authenticated Delta calls / Trading IP whitelist may fail there. For live trading, run backend locally from the whitelisted machine or use fixed-egress hosting. Free always-on fixed-IP hosting is not guaranteed.
Delta Copilot has no documented public integration interface assumed here. The provider adapter is a placeholder; do not scrape its UI. Groq is the working prototype provider.
