
import React, { useEffect, useState } from 'react'
import {
  Activity, ShieldCheck, Code2, History, Settings, Zap,
  RefreshCw, Play, AlertTriangle, Lock, StopCircle,
  Menu, X, ArrowUpRight, CheckCircle2, Terminal,
  Wrench, ChevronDown, ChevronUp
} from 'lucide-react'

const API = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

async function api(path, opts = {}) {
  const response = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.detail || 'Request failed')
  }

  return data
}

function Status({ passed }) {
  return (
    <span className={`status ${passed ? 'status-pass' : 'status-fail'}`}>
      {passed ? 'PASSED' : 'FAILED'}
    </span>
  )
}

function RepairReport({ ver }) {
  const [showOriginal, setShowOriginal] = useState(false)
  const [expanded, setExpanded] = useState({})

  if (!ver) return null

  const attempts = ver.repair_attempts || []

  const toggleAttempt = (index) => {
    setExpanded(previous => ({
      ...previous,
      [index]: !previous[index]
    }))
  }

  return (
    <section className="card verification-card">
      <div className="report-heading">
        <div>
          <small>EXECUTION ANALYSIS</small>
          <h2>Verification Report</h2>
        </div>
        <Status passed={ver.passed} />
      </div>

      <div className="report-meta">
        <span>Stage: {ver.stage || '—'}</span>
        <span>Exit code: {ver.exit_code ?? '—'}</span>
      </div>

      <div className="repair-summary">
        <div className="summary-item">
          <Terminal size={19} />
          <div>
            <small>Initial execution</small>
            <b>{ver.initial_passed ? 'Passed' : 'Failed'}</b>
          </div>
        </div>

        <div className="summary-item">
          <Wrench size={19} />
          <div>
            <small>Repair attempts</small>
            <b>{ver.repair_count ?? 0}</b>
          </div>
        </div>

        <div className="summary-item">
          <CheckCircle2 size={19} />
          <div>
            <small>Final verification</small>
            <b>{ver.passed ? 'Successful' : 'Unsuccessful'}</b>
          </div>
        </div>
      </div>

      <div className="repair-timeline">
        <div className="timeline-item">
          <span className="timeline-dot">01</span>
          <div>
            <b>Initial code execution</b>
            <span className={ver.initial_passed ? 'success' : 'fail'}>
              {ver.initial_passed ? 'Execution passed' : 'Execution failed'}
            </span>
          </div>
        </div>

        <div className="timeline-item">
          <span className="timeline-dot">02</span>
          <div>
            <b>Error diagnosis</b>
            <span>
              {ver.initial_error ? 'Execution error captured' : 'No initial error'}
            </span>
          </div>
        </div>

        <div className="timeline-item">
          <span className="timeline-dot">03</span>
          <div>
            <b>AI code repair</b>
            <span>
              {ver.repaired
                ? `${ver.repair_count} repair attempt(s)`
                : 'No repair required'}
            </span>
          </div>
        </div>

        <div className="timeline-item">
          <span className="timeline-dot">04</span>
          <div>
            <b>Reverification</b>
            <span className={ver.passed ? 'success' : 'fail'}>
              {ver.passed ? 'Final code passed' : 'Final code did not pass'}
            </span>
          </div>
        </div>
      </div>

      {ver.initial_error && (
        <div className="report-block">
          <label>Original execution error</label>
          <pre>{ver.initial_error}</pre>
        </div>
      )}

      <div className="report-block">
        <button
          className="expand-button"
          onClick={() => setShowOriginal(!showOriginal)}
        >
          <span>Original submitted code</span>
          {showOriginal ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {showOriginal && (
          <pre>{ver.original_code || 'Not available'}</pre>
        )}
      </div>

      {attempts.length > 0 && (
        <div className="repair-history">
          <div className="section-heading">
            <div>
              <small>AI DIAGNOSIS & CORRECTION</small>
              <h3>Repair history</h3>
            </div>
            <span className="tag">{attempts.length} attempt(s)</span>
          </div>

          {attempts.map((attempt, index) => (
            <div className="repair-detail" key={attempt.attempt || index}>
              <button
                className="repair-detail-heading"
                onClick={() => toggleAttempt(index)}
              >
                <span className="repair-title">
                  <Wrench size={16} />
                  <b>Repair attempt {attempt.attempt || index + 1}</b>
                </span>

                <span className="repair-heading-right">
                  <span className={
                    attempt.status === 'passed' ? 'success' : 'fail'
                  }>
                    {(attempt.status || 'completed').toUpperCase()}
                  </span>
                  {expanded[index]
                    ? <ChevronUp size={16} />
                    : <ChevronDown size={16} />}
                </span>
              </button>

              {expanded[index] && (
                <div className="repair-detail-body">
                  <label>AI explanation</label>
                  <p>
                    {attempt.explanation || 'Code correction attempted.'}
                  </p>

                  {attempt.error && (
                    <>
                      <label>Previous execution error</label>
                      <pre>{attempt.error}</pre>
                    </>
                  )}

                  {attempt.repaired_code && (
                    <>
                      <label>Repaired code</label>
                      <pre>{attempt.repaired_code}</pre>
                    </>
                  )}

                  {attempt.execution_output && (
                    <>
                      <label>Execution output after repair</label>
                      <pre>{attempt.execution_output}</pre>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="report-block">
        <label>Final execution output</label>
        <pre>
          {ver.stdout || ver.stderr || ver.error || 'No output'}
        </pre>
      </div>

      {ver.final_code && (
        <div className="report-block">
          <label>Final verified code</label>
          <pre>{ver.final_code}</pre>
        </div>
      )}
    </section>
  )
}

export default function App() {
  const [page, P] = useState('Overview')
  const [health, H] = useState({})
  const [ticker, T] = useState({})
  const [markets, setMarkets] = useState([])
  const [marketUpdated, setMarketUpdated] = useState(null)
  const [marketError, setMarketError] = useState('')
  const [symbol, S] = useState('BTCUSD')
  const [task, Q] = useState(
    'Generate Python code to fetch the BTCUSD ticker from Delta Exchange India and print its mark price.'
  )
  const [code, C] = useState('')
  const [gen, G] = useState(null)
  const [ver, V] = useState(null)
  const [busy, B] = useState(false)
  const [toast, N] = useState('')
  const [audit, A] = useState([])
  const [side, D] = useState('buy')
  const [qty, U] = useState('1')
  const [limit, L] = useState('')
  const [preview, R] = useState(null)
  const [menu, M] = useState(false)

  const note = (message) => {
    N(message)
    setTimeout(() => N(''), 4000)
  }

  async function refresh() {
    try {
      const healthData = await api('/api/health')
      H(healthData)
    } catch (e) {
      H({ status: 'offline', error: e.message })
    }

    try {
      const marketData = await api('/api/market')
      if (!Array.isArray(marketData.markets)) {
        throw new Error('Invalid market response')
      }

      setMarkets(marketData.markets)
      setMarketUpdated(new Date())
      setMarketError('')

      const selected = marketData.markets.find(
        item => item.symbol === symbol && item.success
      )

      if (selected) {
        T({
          symbol: selected.symbol,
          mark_price: selected.mark_price,
          spot_price: selected.spot_price,
          mark_change_24h: selected.change_24h,
          volume: selected.volume_24h,
          product_trading_status: selected.trading_status,
          timestamp: selected.timestamp
        })
      } else {
        setMarketError(`No live ticker available for ${symbol}`)
      }
    } catch (e) {
      setMarketError(e.message)
    }
  }

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, 5000)
    return () => clearInterval(id)
  }, [symbol])

  async function generate() {
    B(true)
    V(null)

    try {
      const result = await api('/api/agent/generate', {
        method: 'POST',
        body: JSON.stringify({ task })
      })

      G(result)
      C(result.code || '')
      note('Code generated. Review before running.')
    } catch (e) {
      note(e.message)
    } finally {
      B(false)
    }
  }

  async function verify() {
    B(true)

    try {
      const result = await api('/api/agent/verify', {
        method: 'POST',
        body: JSON.stringify({ code, task })
      })

      V(result)

      if (result.final_code) {
        C(result.final_code)
      }

      if (result.passed && result.repaired) {
        note(`Code repaired and verified. Attempts: ${result.repair_count}`)
      } else if (result.passed) {
        note('Verification passed')
      } else {
        note('Verification failed after repair attempts')
      }
    } catch (e) {
      note(e.message)
    } finally {
      B(false)
    }
  }

  async function makePreview() {
    B(true)

    try {
      const result = await api('/api/trade/preview', {
        method: 'POST',
        body: JSON.stringify({
          product_symbol: symbol,
          side,
          size: Number(qty),
          order_type: limit ? 'limit' : 'market',
          limit_price: limit ? Number(limit) : null
        })
      })

      R(result)
    } catch (e) {
      note(e.message)
    } finally {
      B(false)
    }
  }

  async function approve(confirm) {
    if (!preview?.preview_id) return

    try {
      const result = await api('/api/trade/approve', {
        method: 'POST',
        body: JSON.stringify({
          preview_id: preview.preview_id,
          confirm
        })
      })

      note(result.message || result.status)
      R(null)
      loadAudit()
    } catch (e) {
      note(e.message)
    }
  }

  async function loadAudit() {
    try {
      const result = await api('/api/audit')
      A(result.events || [])
    } catch (e) {
      note(e.message)
    }
  }

  async function stop() {
    try {
      const result = await api('/api/emergency-stop', {
        method: 'POST'
      })
      note(result.message || 'Emergency stop activated')
      refresh()
    } catch (e) {
      note(e.message)
    }
  }

  const price = Number(ticker.mark_price || ticker.close || 0)

  const nav = [
    ['Overview', Activity],
    ['API Agent', Code2],
    ['TradeGuard', ShieldCheck],
    ['Audit Trail', History],
    ['Settings', Settings]
  ]

  return (
    <div className="app">
      {menu && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => M(false)}
        />
      )}

      <aside className={menu ? 'sidebar show' : 'sidebar'}>
        <div className="brand">
          <span className="logo"><Zap /></span>
          <div>
            <b>AlgoCrypt</b>
            <small>VERIFY THE CODE. GUARD THE TRADE.</small>
          </div>
          <button className="close" onClick={() => M(false)}>
            <X />
          </button>
        </div>

        <div className="exchange">● DELTA EXCHANGE INDIA</div>

        <label className="navlabel">WORKSPACE</label>

        {nav.map(([name, Icon]) => (
          <button
            className={page === name ? 'nav active' : 'nav'}
            key={name}
            onClick={() => {
              P(name)
              M(false)
              if (name === 'Audit Trail') loadAudit()
            }}
          >
            <Icon size={17} />
            {name}
          </button>
        ))}

        <div className="bottom">
          <Lock size={15} />
          Credentials stay on backend
          <small>PROTOTYPE · v1.2</small>
        </div>
      </aside>

      <main className="main">
        <header>
          <button className="hamb" onClick={() => M(true)}>
            <Menu />
          </button>

          <span>WORKSPACE / <b>{page}</b></span>

          <div className="right">
            <span className={health.status === 'ok' ? 'online' : 'offline'}>
              ● {health.status === 'ok'
                ? 'Backend connected'
                : 'Backend offline'}
            </span>
            <button className="refresh" onClick={refresh}>
              <RefreshCw size={16} />
            </button>
          </div>
        </header>

        <div className="content">

          {/* OVERVIEW */}
          {page === 'Overview' && (
            <>
              <div className="intro flex">
                <div>
                  <small>INTELLIGENT TRADING WORKSPACE</small>
                  <h1>Good trading starts with <em>verification.</em></h1>
                  <p>
                    Build, verify and control automated trading workflows
                    with Delta Exchange.
                  </p>
                </div>

                <button className="stop" onClick={stop}>
                  <StopCircle size={15} />
                  Emergency stop
                </button>
              </div>

              <div className="stats">
                {[
                  ['MARKET', symbol],
                  ['MARK PRICE', price ? '$' + price.toLocaleString() : '—'],
                  ['AI PROVIDER', health.ai_provider || '—'],
                  ['LIVE TRADING', health.live_trading_enabled ? 'Enabled' : 'Disabled']
                ].map(([heading, value]) => (
                  <div className="stat" key={heading}>
                    <small>{heading}</small>
                    <b>{value}</b>
                    <span>
                      {heading === 'AI PROVIDER'
                        ? (health.groq_configured ? 'Configured' : 'Check backend')
                        : heading === 'LIVE TRADING'
                          ? 'Approval required'
                          : 'Live exchange data'}
                    </span>
                  </div>
                ))}
              </div>

              <section className="card market-section">
                <div className="actions market-heading">
                  <div>
                    <small>DELTA EXCHANGE INDIA</small>
                    <h2>Live Market Watch</h2>
                    <p>Public ticker data · Refreshes every 5 seconds</p>
                  </div>
                  <div className="market-controls">
                    <span className={marketError ? 'offline' : 'online'}>
                      ● {marketError ? 'Market feed issue' : 'LIVE'}
                    </span>
                    <button className="secondary" onClick={refresh} title="Refresh market data">
                      <RefreshCw size={14} /> Refresh
                    </button>
                  </div>
                </div>

                {marketError && (
                  <p className="fail market-error">Market update: {marketError}</p>
                )}

                <div className="market-grid">
                  {markets.map(item => {
                    const change = Number(item.change_24h || 0)
                    const positive = change >= 0

                    return (
                      <div className="market-item" key={item.symbol}>
                        <div className="market-item-top">
                          <b>{item.symbol}</b>
                          <span className={item.trading_status === 'operational' ? 'success' : 'fail'}>
                            ● {item.trading_status || 'Unknown'}
                          </span>
                        </div>
                        <h2>
                          {item.success && item.mark_price != null
                            ? '$' + Number(item.mark_price).toLocaleString('en-US', { maximumFractionDigits: 6 })
                            : 'Unavailable'}
                        </h2>
                        <span className={positive ? 'success' : 'fail'}>
                          {positive ? '▲ +' : '▼ '}{Math.abs(change).toFixed(2)}% (24h)
                        </span>
                        <div className="kv">
                          <span>Spot price</span>
                          <b>{item.spot_price ?? '—'}</b>
                        </div>
                        <div className="kv">
                          <span>24h volume</span>
                          <b>{item.volume_24h != null ? Number(item.volume_24h).toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'}</b>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="market-updated">
                  Last updated: {marketUpdated ? marketUpdated.toLocaleTimeString() : 'Waiting for data'}
                </div>
              </section>

              <div className="columns">
                <section className="card">
                  <small>LIVE MARKET</small>
                  <h2>Market snapshot</h2>

                  <select
                    value={symbol}
                    onChange={e => S(e.target.value)}
                  >
                    <option>BTCUSD</option>
                    <option>ETHUSD</option>
                  </select>

                  <h1>{price ? '$' + price.toLocaleString() : 'Waiting for ticker'}</h1>
                  <p>Delta Exchange India · {symbol}</p>
                  <hr />

                  <div className="kv">
                    <span>Mark price</span>
                    <b>{ticker.mark_price || '—'}</b>
                  </div>

                  <div className="kv">
                    <span>24h volume</span>
                    <b>{ticker.volume || '—'}</b>
                  </div>
                </section>

                <section className="card">
                  <small>YOUR WORKFLOW</small>
                  <h2>Two intelligent layers</h2>

                  <div className="feature">
                    <Code2 />
                    <div>
                      <b>API Verification Agent</b>
                      <p>Generate code, execute it and inspect test results.</p>
                      <button onClick={() => P('API Agent')}>
                        Open agent <ArrowUpRight size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="feature">
                    <ShieldCheck />
                    <div>
                      <b>TradeGuard</b>
                      <p>Evaluate proposed orders before approval.</p>
                      <button onClick={() => P('TradeGuard')}>
                        Open TradeGuard <ArrowUpRight size={13} />
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              <div className="warning">
                <AlertTriangle />
                <div>
                  <b>Safety by design</b>
                  <p>
                    Market data is live. Orders are simulated unless
                    live trading is deliberately enabled on the backend.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* API AGENT */}
          {page === 'API Agent' && (
            <>
              <div className="intro">
                <small>LAYER 01 · API COPILOT VERIFICATION</small>
                <h1>Build. Test. <em>Verify.</em></h1>
                <p>
                  Generate Delta API code, inspect it, execute it and
                  automatically repair failures.
                </p>
              </div>

              <section className="card">
                <label>Describe your API task</label>
                <textarea
                  rows="3"
                  value={task}
                  onChange={e => Q(e.target.value)}
                />

                <div className="actions">
                  <small>
                    Provider: {health.ai_provider || 'backend configured'}
                    {' · '}Secrets stay server-side
                  </small>

                  <button
                    className="primary"
                    disabled={busy}
                    onClick={generate}
                  >
                    <Zap size={15} />
                    {busy ? 'Generating…' : 'Generate API code'}
                  </button>
                </div>
              </section>

              {gen && (
                <section className="card">
                  <small>GENERATION RESULT · {gen.provider}</small>
                  <h2>Generated code</h2>
                  <p>{gen.explanation}</p>

                  <textarea
                    className="code"
                    rows="15"
                    value={code}
                    onChange={e => C(e.target.value)}
                    spellCheck="false"
                  />

                  <div className="actions">
                    <small>Review code. Do not insert credentials.</small>
                    <button
                      className="primary"
                      disabled={busy || !code.trim()}
                      onClick={verify}
                    >
                      <Play size={15} />
                      {busy ? 'Verifying / repairing…' : 'Run verification'}
                    </button>
                  </div>
                </section>
              )}

              <RepairReport ver={ver} />
            </>
          )}

          {/* TRADEGUARD */}
          {page === 'TradeGuard' && (
            <>
              <div className="intro">
                <small>LAYER 02 · PRE-EXECUTION SAFETY</small>
                <h1>Every trade deserves a <em>second check.</em></h1>
                <p>
                  Configure a proposed order and evaluate it against
                  live market data and safety limits.
                </p>
              </div>

              <div className="columns">
                <section className="card">
                  <h2>Proposed order</h2>

                  <label>Contract</label>
                  <select
                    value={symbol}
                    onChange={e => S(e.target.value)}
                  >
                    <option>BTCUSD</option>
                    <option>ETHUSD</option>
                  </select>

                  <label>Direction</label>
                  <div className="toggle">
                    <button
                      className={side === 'buy' ? 'chosen' : ''}
                      onClick={() => D('buy')}
                    >
                      Buy
                    </button>
                    <button
                      className={side === 'sell' ? 'chosen sell' : ''}
                      onClick={() => D('sell')}
                    >
                      Sell
                    </button>
                  </div>

                  <label>Quantity</label>
                  <input
                    type="number"
                    min="0"
                    value={qty}
                    onChange={e => U(e.target.value)}
                  />

                  <label>Limit price (blank = market)</label>
                  <input
                    type="number"
                    value={limit}
                    onChange={e => L(e.target.value)}
                    placeholder={String(price || 'Market price')}
                  />

                  <button
                    className="primary wide"
                    onClick={makePreview}
                    disabled={busy}
                  >
                    {busy ? 'Evaluating…' : 'Evaluate with TradeGuard'}
                  </button>
                </section>

                <section className="card">
                  <small>RISK POLICY</small>
                  <h2>Configured safeguards</h2>

                  {[
                    ['Maximum quantity', 'Backend configured'],
                    ['Maximum notional', 'Backend configured'],
                    ['Account connectivity', 'Required for approval'],
                    ['Human approval', 'Always required'],
                    ['Live submission', 'Backend controlled']
                  ].map(item => (
                    <div className="kv" key={item[0]}>
                      <span>{item[0]}</span>
                      <b>{item[1]}</b>
                    </div>
                  ))}
                </section>
              </div>

              {preview && (
                <section className="card">
                  <div className="actions">
                    <h2>{preview.decision}</h2>
                    <b className={preview.passed ? 'success' : 'fail'}>
                      {preview.passed ? 'CHECKS PASSED' : 'BLOCKED'}
                    </b>
                  </div>

                  <div className="kv">
                    <span>Reference price</span>
                    <b>${preview.reference_price}</b>
                  </div>

                  <div className="kv">
                    <span>Estimated notional</span>
                    <b>${preview.estimated_notional_usd}</b>
                  </div>

                  {(preview.checks || []).map(check => (
                    <div className="kv" key={check.name}>
                      <span>{check.passed ? '✓' : '✕'} {check.name}</span>
                      <b>{check.detail}</b>
                    </div>
                  ))}

                  <p>{preview.explanation}</p>

                  <div className="actions">
                    <button
                      className="secondary"
                      onClick={() => approve(false)}
                    >
                      Reject
                    </button>

                    <button
                      className="primary"
                      disabled={!preview.passed}
                      onClick={() => approve(true)}
                    >
                      Approve {health.live_trading_enabled ? '& submit' : 'simulation'}
                    </button>
                  </div>
                </section>
              )}
            </>
          )}

          {/* AUDIT TRAIL */}
          {page === 'Audit Trail' && (
            <>
              <div className="intro">
                <small>MONITORING</small>
                <h1>Decisions you can <em>trace.</em></h1>
                <p>Recorded verification and trade-control events.</p>
              </div>

              <section className="card">
                <div className="actions">
                  <h2>Recent events</h2>
                  <button className="secondary" onClick={loadAudit}>
                    Refresh
                  </button>
                </div>

                {audit.length ? audit.map(event => (
                  <div className="kv" key={event.id}>
                    <span>
                      <b>{event.event}</b>
                      <small>{new Date(event.at).toLocaleString()}</small>
                    </span>
                    <b>{event.status}</b>
                  </div>
                )) : (
                  <p>No events yet.</p>
                )}
              </section>
            </>
          )}

          {/* SETTINGS */}
          {page === 'Settings' && (
            <>
              <div className="intro">
                <small>CONFIGURATION</small>
                <h1>Connection & <em>controls.</em></h1>
                <p>
                  Credentials are configured in backend/.env,
                  never in the browser.
                </p>
              </div>

              <section className="card">
                <h2>System status</h2>

                {[
                  ['AI provider', health.ai_provider],
                  ['Groq key', health.groq_configured ? 'Configured' : 'Missing'],
                  ['Delta credentials', health.delta_credentials_configured ? 'Configured' : 'Missing'],
                  ['Live trading', health.live_trading_enabled ? 'Enabled' : 'Disabled']
                ].map(item => (
                  <div className="kv" key={item[0]}>
                    <span>{item[0]}</span>
                    <b>{item[1] || 'Unknown'}</b>
                  </div>
                ))}
              </section>

              <section className="card">
                <h2>Delta Copilot integration</h2>
                <p>
                  Integration adapter is reserved for a future officially
                  supported Delta Copilot API/SDK. This prototype does not
                  scrape or automate Copilot's interface.
                </p>
                <span className="tag">Awaiting supported interface</span>
              </section>
            </>
          )}

        </div>

        <footer>
          ALGOCRYPT · Independent prototype built on Delta Exchange APIs
        </footer>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
