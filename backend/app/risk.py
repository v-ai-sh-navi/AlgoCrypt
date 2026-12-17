from .config import s
def assess(req,ticker,account):
    r=ticker.get("result",ticker)
    price=float(req.get("limit_price") or r.get("mark_price") or r.get("close") or 0)
    qty=float(req["size"]); notional=price*qty
    checks=[
      {"name":"Reference price available","passed":price>0,"detail":f"Price {price}"},
      {"name":"Quantity limit","passed":0<qty<=s.max_qty,"detail":f"{qty} / max {s.max_qty}"},
      {"name":"Notional limit","passed":notional<=s.max_notional,"detail":f"${notional:.2f} / max ${s.max_notional:.2f}"},
      {"name":"Valid side","passed":req["side"] in ("buy","sell"),"detail":req["side"]},
      {"name":"Authenticated account","passed":account is not None,"detail":"Account data available" if account else "Unavailable; live submission blocked"}]
    passed=all(x["passed"] for x in checks)
    return {"passed":passed,"decision":"READY FOR APPROVAL" if passed else "BLOCKED","reference_price":price,"estimated_notional_usd":round(notional,2),"checks":checks,"explanation":"All checks passed; user approval still required." if passed else "Mandatory checks failed; order blocked."}
