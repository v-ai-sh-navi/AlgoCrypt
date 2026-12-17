
import os
from dotenv import load_dotenv

load_dotenv()


class S:
    origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173"
    ).split(",")
    if origin.strip()
]

    base = os.getenv(
        "DELTA_BASE_URL",
        "https://api.india.delta.exchange"
    ).rstrip("/")

    key = os.getenv("DELTA_API_KEY", "")
    secret = os.getenv("DELTA_API_SECRET", "")

    live = (
        os.getenv("ENABLE_LIVE_TRADING", "false").lower()
        == "true"
    )

    provider = os.getenv("AI_PROVIDER", "groq").lower()
    groq_key = os.getenv("GROQ_API_KEY", "")

    model = os.getenv(
        "GROQ_MODEL",
        "openai/gpt-oss-120b"
    )

    timeout = int(os.getenv("MAX_CODE_SECONDS", "5"))
    max_bytes = int(os.getenv("MAX_CODE_BYTES", "12000"))

    max_qty = float(os.getenv("MAX_ORDER_QUANTITY", "10"))
    max_notional = float(os.getenv("MAX_NOTIONAL_USD", "500"))

    # Maximum automatic repair attempts: 2
    max_repairs = min(
        2,
        max(0, int(os.getenv("MAX_REPAIR_ATTEMPTS", "2")))
    )


s = S()

