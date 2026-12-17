
import json
import re

from .config import s


class DeltaCopilotAdapter:
    async def generate(self, task):
        raise NotImplementedError(
            "Requires an officially supported Delta Copilot API/SDK."
        )


def clean_code(code):
    """Remove Markdown fences if the model includes them."""
    code = (code or "").strip()
    code = re.sub(r"^```(?:python)?\s*", "", code)
    code = re.sub(r"\s*```$", "", code)
    return code.strip()



async def ask_groq(messages):
    if not s.groq_key:
        raise RuntimeError("GROQ_API_KEY is not configured.")

    from groq import AsyncGroq

    client = AsyncGroq(api_key=s.groq_key)

    response = await client.chat.completions.create(
        model=s.model,
        temperature=0,
        response_format={"type": "json_object"},
        messages=messages
    )

    content = response.choices[0].message.content

    if not content:
        raise RuntimeError("Groq returned an empty response.")

    try:
        result = json.loads(content)
    except json.JSONDecodeError as e:
        raise RuntimeError(
            f"Groq returned invalid JSON: {e}"
        ) from e

    if not isinstance(result, dict):
        raise RuntimeError("Groq response must be a JSON object.")

    required = {"explanation", "code", "suggested_tests"}
    missing = required - result.keys()

    if missing:
        raise RuntimeError(
            f"Groq response missing keys: {sorted(missing)}"
        )

    if not isinstance(result["code"], str) or not result["code"].strip():
        raise RuntimeError("Groq returned empty or invalid code.")

    return result




async def generate(task):
    # Reliable template for Delta Exchange ticker tasks.
    task_lower = task.lower()

    if (
        "ticker" in task_lower
        and ("mark price" in task_lower or "mark_price" in task_lower)
        and "delta" in task_lower
    ):
        match = re.search(r"\b[A-Z]{3,10}USD\b", task.upper())
        symbol = match.group(0) if match else "BTCUSD"

        code = f'''import httpx

BASE_URL = "https://api.india.delta.exchange"
SYMBOL = "{symbol}"

def fetch_mark_price(symbol):
    url = f"{{BASE_URL}}/v2/tickers/{{symbol}}"

    response = httpx.get(url, timeout=10)
    response.raise_for_status()

    data = response.json()

    if not data.get("success"):
        raise RuntimeError("Delta API returned success=false")

    ticker = data.get("result")

    if not isinstance(ticker, dict):
        raise RuntimeError("Unexpected ticker response structure")

    if ticker.get("symbol") != symbol:
        raise RuntimeError(
            f"Returned symbol {{ticker.get('symbol')}} "
            f"does not match requested {{symbol}}"
        )

    mark_price = ticker.get("mark_price")

    if mark_price is None:
        raise RuntimeError("Missing mark_price")

    price = float(mark_price)

    if price <= 0:
        raise RuntimeError("Invalid mark price")

    return price


if __name__ == "__main__":
    price = fetch_mark_price(SYMBOL)
    print(f"{{SYMBOL}} mark price: {{price}}")
'''

        return {
            "provider": "algocrypt-verified-template",
            "model": "delta-ticker-template",
            "explanation": (
                f"Uses Delta Exchange India's symbol-specific ticker "
                f"endpoint, validates the response and prints "
                f"the {symbol} mark price."
            ),
            "code": code,
            "suggested_tests": [
                "HTTP response is successful",
                "API success field is true",
                "Returned symbol matches requested symbol",
                "Mark price is positive"
            ]
        }

    # General API generation continues to use Groq.
    if s.provider == "groq" and s.groq_key:
        result = await ask_groq([
            {
                "role": "system",
                "content": """
You are AlgoCrypt's API code generation assistant.

Return valid JSON with exactly these keys:
explanation, code, suggested_tests.

Generate standalone Python code for Delta Exchange India.

Use httpx for HTTP requests.
Never hardcode credentials.
Never generate withdrawal or credential-exfiltration code.
Check HTTP status and validate API responses.
Raise exceptions when validation fails.
Do not claim code was tested.
Return JSON only, without Markdown fences.
"""
            },
            {"role": "user", "content": task}
        ])

        result["code"] = clean_code(result.get("code", ""))

        return {
            "provider": "groq",
            "model": s.model,
            **result
        }

    raise RuntimeError(
        "Groq is not configured. Please configure GROQ_API_KEY."
    )


async def repair(task, code, error):
    """Ask Groq to repair code using the actual verification error."""

    result = await ask_groq([
        {
            "role": "system",
            "content": """

You are AlgoCrypt's Python debugging and repair agent.

Return exactly one valid JSON object with these keys:
- explanation: string
- code: string containing complete Python source code
- suggested_tests: array of short strings

STRICT JSON RULES:
- Return JSON only.
- No Markdown fences.
- Escape newlines and quotation marks correctly inside JSON strings.
- Do not include comments or explanations outside the JSON object.
- suggested_tests must be an array, not a string.
- Do not include code snippets inside suggested_tests.

REPAIR RULES:
- Preserve the original task.
- Use httpx for HTTP requests.
- Never add credentials or expose secrets.
- Never generate withdrawal or credential-exfiltration code.
- Use only the Delta Exchange India API.
- Do not invent fallback endpoints.
- Fix the actual reported error.
- Return complete standalone executable Python code.
- Raise exceptions when HTTP requests or validation fail.
- Do not claim code passed before execution.

DELTA TICKER API:
- Endpoint: https://api.india.delta.exchange/v2/tickers/{symbol}
- The result field is a dictionary containing symbol and mark_price.
- Do not treat result as a list.
- Do not use /api/v2/tickers.
- Validate success, symbol and mark_price.
"""
        },
        {
            "role": "user",
            "content": f"""
ORIGINAL TASK:
{task}

CURRENT CODE:
{code}

ACTUAL VERIFICATION ERROR:
{error}

Repair the code and return the complete corrected version.
"""
        }
    ])

    result["code"] = clean_code(result.get("code", ""))

    if not result["code"]:
        raise RuntimeError("Groq returned empty repaired code.")

    return result
