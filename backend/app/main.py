
import uuid
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .config import s
from .delta import Delta
from .agent import generate, repair
from .runner import run
from .risk import assess
from .db import init, log, events


app = FastAPI(title="AlgoCrypt API", version="1.2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=s.origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

d = Delta()
pending = {}


# -------------------- REQUEST MODELS --------------------

class Task(BaseModel):
    task: str = Field(min_length=5, max_length=2000)


class Code(BaseModel):
    code: str = Field(min_length=1, max_length=12000)
    task: Optional[str] = Field(default=None, max_length=2000)


class Trade(BaseModel):
    product_symbol: str = "BTCUSD"
    side: Literal["buy", "sell"]
    order_type: Literal["market", "limit"] = "market"
    size: float = Field(gt=0)
    limit_price: Optional[float] = Field(default=None, gt=0)


class Approval(BaseModel):
    preview_id: str
    confirm: bool


# -------------------- STARTUP --------------------

@app.on_event("startup")
async def startup():
    init()


# -------------------- HEALTH & MARKET --------------------

@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "ai_provider": s.provider,
        "groq_configured": bool(s.groq_key),
        "delta_credentials_configured": bool(s.key and s.secret),
        "live_trading_enabled": s.live
    }


@app.get("/api/market/{symbol}")
async def market(symbol: str):
    try:
        return await d.ticker(symbol.upper())
    except Exception as e:
        raise HTTPException(502, str(e))


@app.get("/api/market")
async def market_watchlist():
    symbols = ["BTCUSD", "ETHUSD", "SOLUSD", "XRPUSD"]

    results = []

    for symbol in symbols:
        try:
            data = await d.ticker(symbol)
            ticker = data.get("result", {})

            if isinstance(ticker, list):
                ticker = ticker[0] if ticker else {}

            results.append({
                "symbol": symbol,
                "success": data.get("success", False),
                "mark_price": ticker.get("mark_price"),
                "spot_price": ticker.get("spot_price"),
                "change_24h": ticker.get("mark_change_24h"),
                "volume_24h": ticker.get("volume"),
                "trading_status": ticker.get("product_trading_status"),
                "timestamp": ticker.get("timestamp")
            })

        except Exception as e:
            results.append({
                "symbol": symbol,
                "success": False,
                "error": str(e)
            })

    return {"markets": results}

@app.get("/api/products")
async def products():
    try:
        return await d.products()
    except Exception as e:
        raise HTTPException(502, str(e))


@app.get("/api/account")
async def account():
    try:
        return {
            "balances": await d.balances(),
            "positions": await d.positions()
        }
    except Exception as e:
        raise HTTPException(502, str(e))


# -------------------- API AGENT: GENERATE --------------------

@app.post("/api/agent/generate")
async def agent(req: Task):
    try:
        out = await generate(req.task)

        log(
            "generation",
            "success",
            {
                "task": req.task,
                "provider": out.get("provider")
            }
        )

        return out

    except Exception as e:
        log("generation", "error", {"error": str(e)})
        raise HTTPException(502, str(e))


# -------------------- API AGENT: VERIFY & AUTO-REPAIR --------------------

@app.post("/api/agent/verify")
async def verify(req: Code):

    original_code = req.code
    current_code = req.code

    task = req.task or (
        "Review and verify the supplied Python code. "
        "Preserve its existing functionality."
    )

    # First execution
    result = run(current_code)
    initial_result = result

    if result.get("passed"):
        initial_error = None
    else:
        initial_error = (
            result.get("error")
            or result.get("stderr")
            or result.get("stdout")
            or "Verification failed without an error message."
        )

    attempts = []

    # Automatically repair failed code, with a configured attempt limit.
    for attempt_number in range(1, s.max_repairs + 1):

        if result.get("passed"):
            break

        if not s.groq_key or s.provider != "groq":
            break

        error = (
            result.get("error")
            or result.get("stderr")
            or result.get("stdout")
            or "Verification failed without an error message."
        )

        try:
            repaired = await repair(
                task=task,
                code=current_code,
                error=error
            )

            candidate = repaired.get("code", "").strip()

            if not candidate:
                attempts.append({
                    "attempt": attempt_number,
                    "status": "repair_error",
                    "explanation": repaired.get("explanation"),
                    "error": "Groq returned empty repaired code."
                })
                break

            if candidate == current_code:
                attempts.append({
                    "attempt": attempt_number,
                    "status": "unchanged",
                    "explanation": repaired.get("explanation"),
                    "error": error,
                    "repaired_code": candidate,
                    "execution_output": None
                })
                break

            # Execute repaired code.
            new_result = run(candidate)

            attempts.append({
                "attempt": attempt_number,
                "status": (
                    "passed"
                    if new_result.get("passed")
                    else "failed"
                ),
                "explanation": repaired.get("explanation"),
                "error": error,
                "repaired_code": candidate,
                "execution_output": (
                    new_result.get("stdout")
                    or new_result.get("stderr")
                    or new_result.get("error")
                    or "No output"
                )
            })

            current_code = candidate
            result = new_result

        except Exception as e:
            attempts.append({
                "attempt": attempt_number,
                "status": "repair_error",
                "error": f"{type(e).__name__}: {str(e)}"
            })
            break

    was_repaired = current_code != original_code

    response = {
        **result,
        "original_code": original_code,
        "final_code": current_code,
        "initial_error": initial_error,
        "initial_passed": initial_result.get("passed", False),
        "repaired": was_repaired,
        "repair_count": len(attempts),
        "repair_attempts": attempts
    }

    log(
        "verification",
        "passed" if result.get("passed") else "failed",
        {
            "passed": result.get("passed"),
            "initial_passed": initial_result.get("passed"),
            "repaired": was_repaired,
            "repair_count": len(attempts),
            "stage": result.get("stage")
        }
    )

    return response


# -------------------- TRADEGUARD --------------------

@app.post("/api/trade/preview")
async def preview(req: Trade):

    try:
        ticker = await d.ticker(req.product_symbol.upper())
    except Exception as e:
        raise HTTPException(
            502,
            f"Could not retrieve live market ticker: {str(e)}"
        )

    try:
        account_data = {
            "balances": await d.balances(),
            "positions": await d.positions()
        }
    except Exception:
        account_data = None

    result = assess(
        req.model_dump(),
        ticker,
        account_data
    )

    preview_id = str(uuid.uuid4())

    pending[preview_id] = {
        "req": req.model_dump(),
        "result": result
    }

    log(
        "trade_preview",
        result["decision"],
        {
            "id": preview_id,
            "risk": result
        }
    )

    return {
        "preview_id": preview_id,
        **result
    }


@app.post("/api/trade/approve")
async def approve(req: Approval):

    item = pending.get(req.preview_id)

    if not item:
        raise HTTPException(
            404,
            "Preview missing or expired"
        )

    if not req.confirm:
        pending.pop(req.preview_id, None)

        log(
            "trade_rejected",
            "rejected",
            {"id": req.preview_id}
        )

        return {
            "status": "rejected",
            "message": "No order submitted"
        }

    if not item["result"]["passed"]:
        raise HTTPException(
            400,
            "TradeGuard blocked this order"
        )

    # Simulation mode: no real Delta order is submitted.
    if not s.live:
        pending.pop(req.preview_id, None)

        log(
            "trade_simulated",
            "simulation_only",
            {"id": req.preview_id}
        )

        return {
            "status": "simulated",
            "message": (
                "Approval recorded; live trading disabled, "
                "no Delta order submitted"
            )
        }

    payload = item["req"].copy()

    payload["order_type"] = (
        "market_order"
        if payload["order_type"] == "market"
        else "limit_order"
    )

    try:
        out = await d.order(payload)

        pending.pop(req.preview_id, None)

        log(
            "trade_submitted",
            "submitted",
            out
        )

        return {
            "status": "submitted",
            "result": out
        }

    except Exception as e:
        log(
            "trade_error",
            "error",
            {"error": str(e)}
        )

        raise HTTPException(502, str(e))


# -------------------- AUDIT & EMERGENCY STOP --------------------

@app.get("/api/audit")
async def audit():
    return {"events": events()}


@app.post("/api/emergency-stop")
async def stop():

    s.live = False

    log(
        "emergency_stop",
        "activated",
        {}
    )

    return {
        "status": "stopped",
        "message": "Live submission disabled for this process"
    }
