# AlgoCrypt
### Verify the Code. Guard the Trade.

**AlgoCrypt** is an AI-powered API verification and trading safety platform designed to make algorithmic trading more reliable and secure. It combines an **API Copilot Verification Agent** with **TradeGuard** to move beyond code generation into automated testing, risk assessment, human approval and controlled trade execution.

## 1. Key Features

**API Copilot Verification Agent**
- Generates API integration code from natural-language instructions using Groq AI.
- Executes generated code to identify errors and diagnose failures.
- Attempts automatic code repair and re-verifies corrected code.
- Provides verification reports with execution status and detected issues.

**TradeGuard – Intelligent Trading Safety**
- Fetches live market data and authenticated account information from Delta Exchange.
- Validates order parameters, quantity and notional limits.
- Blocks orders that fail mandatory risk checks.
- Requires explicit human approval before order submission.
- Supports audit logging and an emergency-stop mechanism.

## 2. Workflow

**Generate → Verify → Risk Assessment → Human Approval → Execute → Audit**

1. Generate API code using natural-language instructions.
2. Execute, diagnose and automatically repair code where possible.
3. Assess proposed trades against configured safety rules.
4. Obtain explicit user approval.
5. Submit approved orders through Delta Exchange when live trading is enabled.
6. Record actions and execution results.

## 3. Delta Exchange Integration

- Uses Delta Exchange REST APIs for market data, account access and order operations.
- Designed for potential direct integration with **Delta Exchange API Copilot**, using an API key provided for Copilot integration, subject to API availability and permissions.
- Complements API Copilot workflows with automated verification and trading safety capabilities.

## 4. Technical Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Python, FastAPI |
| AI | Groq API |
| Exchange Integration | Delta Exchange REST API |
| Database | SQLite (Audit Logging) |
| Deployment | Vercel, Render |

## 5. Deployment & Live Trading

- Frontend and backend are deployed separately.
- Live public market data is available in the hosted application.
- Authenticated account access and conditional live-order submission are implemented in the codebase.
- **Live trading is intentionally disabled (`ENABLE_LIVE_TRADING=false`) in the demo** to prevent unintended real-money transactions.
- During deployment testing, Delta Exchange rejected requests from Render because its outbound IP address did not meet the exchange's Indian API IP-whitelisting restrictions.
- Consequently, hosted live-order execution could not be validated.

Before enabling live trading, additional checks will cover API authentication, IP compatibility, account balance, margin, order parameters, exposure limits, duplicate orders, execution responses and emergency-stop functionality.

**The live execution pathway is implemented but remains subject to successful validation and exchange connectivity.**

## 6. Monetization

- **SaaS Subscriptions:** Premium verification, automated repairs and advanced risk checks for individual traders.
- **Usage-Based Pricing:** Charge developers for API verification runs and AI agent usage.
- **B2B Licensing:** Offer enterprise integration and white-label solutions to exchanges, brokers and fintech platforms.

## 7. Future Scope

- Direct integration with Delta Exchange API Copilot.
- **User-configurable risk limits:** An interface allowing traders to set their own maximum order value, quantity and exposure limits instead of relying on fixed backend configurations.
- Advanced portfolio-level risk and exposure management.
- Support for additional exchanges and trading platforms.
- Enhanced trade monitoring, analytics and audit reporting.

## 8. Project Links

- **Live Application:** https://algo-crypt.vercel.app
- **Backend API:** https://algocrypt.onrender.com
- **API Documentation:** https://algocrypt.onrender.com/docs
- **GitHub Repository:** https://github.com/v-ai-sh-navi/AlgoCrypt

---

**AlgoCrypt — Verify the Code. Guard the Trade.**
