import React, { useState, useEffect, useRef } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import { 
  TrendingUp, TrendingDown, RefreshCw, BarChart2, Shield, UserCheck, 
  Settings, Layers, ChevronDown, CheckCircle, AlertTriangle, AlertCircle, FileText
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

// Custom lightweight markdown renderer
const renderMarkdown = (text) => {
  if (!text) return null;
  return text.split('\n').map((line, idx) => {
    if (line.startsWith('### ')) {
      return <h3 key={idx} style={{ fontSize: '18px', fontWeight: '700', marginTop: '20px', marginBottom: '10px', color: '#ffffff' }}>{line.slice(4)}</h3>;
    }
    if (line.startsWith('## ')) {
      return <h2 key={idx} style={{ fontSize: '22px', fontWeight: '700', marginTop: '26px', marginBottom: '12px', color: '#ffffff', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '6px' }}>{line.slice(3)}</h2>;
    }
    if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ') || line.startsWith('4. ')) {
      return <li key={idx} style={{ marginLeft: '16px', listStyleType: 'decimal', color: '#d1d5db', margin: '6px 0' }}>{line.slice(3)}</li>;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return <li key={idx} style={{ marginLeft: '16px', listStyleType: 'disc', color: '#d1d5db', margin: '6px 0' }}>{line.slice(2)}</li>;
    }
    const boldRegex = /\*\*(.*?)\*\*/g;
    if (boldRegex.test(line)) {
      const parts = line.split('**');
      return (
        <p key={idx} style={{ color: '#d1d5db', margin: '8px 0', lineHeight: '1.6' }}>
          {parts.map((part, i) => i % 2 === 1 ? <strong key={i} style={{ color: '#ffffff', fontWeight: '700' }}>{part}</strong> : part)}
        </p>
      );
    }
    return <p key={idx} style={{ color: '#d1d5db', margin: '8px 0', lineHeight: '1.6', minHeight: line.trim() ? 'auto' : '12px' }}>{line}</p>;
  });
};

function App() {
  const [tickers, setTickers] = useState([]);
  const [selectedTicker, setSelectedTicker] = useState('');
  const [consensusData, setConsensusData] = useState(null);
  const [inputTickers, setInputTickers] = useState('AAPL, MSFT, GOOGL');
  const [activeTab, setActiveTab] = useState('Overview');
  const [runStatus, setRunStatus] = useState({ running: false, logs: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const logEndRef = useRef(null);

  // Load initial tickers list
  const loadTickers = async (autoSelect = '') => {
    try {
      const res = await fetch(`${API_BASE}/tickers`);
      const data = await res.json();
      setTickers(data);
      if (data.length > 0) {
        const nextTicker = autoSelect || data[0].ticker;
        setSelectedTicker(nextTicker);
        loadConsensus(nextTicker);
      }
    } catch (err) {
      console.error('Failed to load tickers:', err);
    }
  };

  // Load specific ticker consensus data
  const loadConsensus = async (ticker) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/consensus/${ticker}`);
      if (!res.ok) throw new Error('Failed to retrieve consensus data.');
      const data = await res.json();
      setConsensusData(data);
      if (data.layout_config?.tab_order) {
        // Handle tab options matching layout config
        setActiveTab('Overview');
      }
    } catch (err) {
      setError(err.message);
      setConsensusData(null);
    } finally {
      setLoading(false);
    }
  };

  // Poll status of active analysis
  useEffect(() => {
    let timer;
    if (runStatus.running) {
      timer = setInterval(async () => {
        try {
          const res = await fetch(`${API_BASE}/status`);
          const data = await res.json();
          setRunStatus(data);
          
          if (!data.running) {
            clearInterval(timer);
            // Workflow complete, reload
            loadTickers();
          }
        } catch (err) {
          console.error('Failed to fetch status:', err);
        }
      }, 1200);
    }
    return () => clearInterval(timer);
  }, [runStatus.running]);

  useEffect(() => {
    loadTickers();
  }, []);

  // Scroll to bottom of logs
  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [runStatus.logs, runStatus.running]);

  const handleRunAnalysis = async () => {
    setError('');
    const tickerArray = inputTickers.split(',').map(t => t.trim()).filter(Boolean);
    if (tickerArray.length === 0) {
      setError('Please enter at least one ticker.');
      return;
    }
    
    try {
      setRunStatus({ running: true, logs: ['[Server] Initiating connection...'] });
      const res = await fetch(`${API_BASE}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tickers: tickerArray })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Trigger failed');
    } catch (err) {
      setError(err.message);
      setRunStatus({ running: false, logs: [] });
    }
  };

  const handleTickerChange = (e) => {
    const val = e.target.value;
    setSelectedTicker(val);
    loadConsensus(val);
  };

  // Helper formatting tools
  const formatMarketCap = (val) => {
    if (!val) return 'N/A';
    if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
    if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
    return `$${(val / 1e6).toFixed(2)}M`;
  };

  const themeColors = consensusData?.layout_config?.theme || {
    primary: '#6366f1',
    secondary: '#4f46e5',
    glow: 'rgba(99, 102, 241, 0.15)',
    gradient: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)'
  };

  const isBuy = consensusData?.opinion === 'BUY';
  const isSell = consensusData?.opinion === 'SELL';
  const opColor = isBuy ? '#10b981' : (isSell ? '#ef4444' : '#f59e0b');

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0b0c10', color: '#f3f4f6', padding: '24px', boxSizing: 'border-box' }}>
      
      {/* 1. TOP HEADER PANEL */}
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '16px 24px', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.08)',
        background: '#12131c', borderRadius: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Layers size={28} color={themeColors.primary} />
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: '800', margin: 0, letterSpacing: '-0.5px' }}>
              Consensus Multi-Agent Analyst Dashboard
            </h1>
            <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: '500' }}>2026 하반기 컨센서스 분석 시스템</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Ticker Dropdown Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '600' }}>종목 선택:</span>
            <div style={{ position: 'relative' }}>
              <select 
                value={selectedTicker}
                onChange={handleTickerChange}
                style={{
                  appearance: 'none', backgroundColor: '#1e2130', color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px',
                  padding: '8px 36px 8px 12px', fontSize: '14px', fontWeight: '700',
                  outline: 'none', cursor: 'pointer', transition: 'all 0.2s'
                }}
              >
                {tickers.length === 0 ? <option value="">분석 데이터 없음</option> : null}
                {tickers.map(t => (
                  <option key={t.ticker} value={t.ticker}>{t.ticker} ({t.opinion})</option>
                ))}
              </select>
              <ChevronDown size={14} style={{ position: 'absolute', right: '12px', top: '12px', color: '#9ca3af', pointerEvents: 'none' }} />
            </div>
          </div>

          {/* Setup new run */}
          <div style={{ display: 'flex', gap: '8px', borderLeft: '1px solid rgba(255,255,255,0.12)', paddingLeft: '16px' }}>
            <input 
              type="text"
              value={inputTickers}
              onChange={(e) => setInputTickers(e.target.value)}
              placeholder="AAPL, MSFT, TSLA"
              disabled={runStatus.running}
              style={{
                backgroundColor: '#161825', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px', padding: '8px 12px', color: '#ffffff',
                fontSize: '13px', width: '160px', outline: 'none'
              }}
            />
            <button 
              onClick={handleRunAnalysis}
              disabled={runStatus.running}
              style={{
                background: runStatus.running ? '#1e2130' : 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                color: '#ffffff', border: 'none', borderRadius: '8px',
                padding: '8px 14px', fontSize: '13px', fontWeight: '700',
                cursor: runStatus.running ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.2s'
              }}
            >
              <RefreshCw size={14} className={runStatus.running ? 'spin-animation' : ''} style={{ animation: runStatus.running ? 'spin 1.5s linear infinite' : 'none' }} />
              {runStatus.running ? '분석 중...' : '분석 실행'}
            </button>
          </div>
        </div>
      </header>

      {/* 2. ERROR BAR */}
      {error && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '8px', padding: '12px 16px', marginBottom: '20px', color: '#ef4444',
          display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px'
        }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* 3. RUN LOGS TERMINAL (Visible when running) */}
      {runStatus.running && (
        <div className="glass-panel" style={{ padding: '16px', marginBottom: '24px', background: '#12131c', border: '1px solid rgba(99, 102, 241, 0.25)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px', color: '#818cf8' }}>
              <Settings size={15} style={{ animation: 'spin 4s linear infinite' }} />
              Multi-Agent Workflow Progress Log (Active)
            </span>
            <span style={{ fontSize: '11px', color: '#6b7280' }}>실시간 분석 추적 중</span>
          </div>
          <div style={{
            backgroundColor: '#07080d', border: '1px solid rgba(255,255,255,0.05)',
            borderRadius: '8px', padding: '12px', height: '140px', overflowY: 'auto',
            fontFamily: 'JetBrains Mono, monospace', fontSize: '12px', color: '#34d399',
            textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '6px'
          }}>
            {runStatus.logs.map((log, idx) => (
              <div key={idx} style={{
                color: log.includes('[ERROR]') ? '#ef4444' : 
                       log.includes('[Warning]') ? '#fbbf24' : 
                       log.includes('[Critic]') ? '#60a5fa' :
                       log.includes('[Analyst]') ? '#c084fc' :
                       log.includes('[Developer]') ? '#f472b6' :
                       log.includes('[Researcher]') ? '#fb7185' : '#34d399'
              }}>
                {log}
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </div>
      )}

      {/* 4. MAIN DASHBOARD CONTENT */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', gap: '16px' }}>
          <RefreshCw size={40} color={themeColors.primary} style={{ animation: 'spin 1.5s linear infinite' }} />
          <span style={{ fontSize: '15px', color: '#9ca3af' }}>데이터를 불러오는 중입니다...</span>
        </div>
      ) : consensusData ? (
        <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: '24px' }}>
          
          {/* LEFT: COMPANY & CONSENSUS STATS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Stock Title Glass Panel */}
            <div className="glass-panel" style={{ padding: '20px', textAlign: 'left', position: 'relative', overflow: 'hidden' }}>
              {/* opinion glow effect background */}
              <div style={{
                position: 'absolute', top: '-60px', right: '-60px', width: '120px', height: '120px',
                borderRadius: '50%', backgroundColor: opColor, filter: 'blur(40px)', opacity: '0.2'
              }} />

              <span style={{ fontSize: '12px', color: themeColors.primary, fontWeight: '700', letterSpacing: '1px' }}>
                {consensusData.ticker}
              </span>
              <h2 style={{ fontSize: '26px', fontWeight: '800', margin: '4px 0 8px 0', color: '#ffffff' }}>
                {consensusData.name}
              </h2>
              <div style={{ display: 'flex', gap: '8px', color: '#9ca3af', fontSize: '12px', marginBottom: '16px' }}>
                <span style={{ background: '#1c1e2d', padding: '3px 8px', borderRadius: '4px' }}>{consensusData.sector}</span>
                <span style={{ background: '#1c1e2d', padding: '3px 8px', borderRadius: '4px' }}>{consensusData.industry}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px' }}>
                <div>
                  <span style={{ fontSize: '11px', color: '#6b7280', display: 'block' }}>CURRENT PRICE</span>
                  <span style={{ fontSize: '28px', fontWeight: '800', color: '#ffffff' }}>
                    ${consensusData.current_price?.toFixed(2)}
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '11px', color: '#6b7280', display: 'block' }}>TARGET PRICE</span>
                  <span style={{ fontSize: '28px', fontWeight: '800', color: opColor }}>
                    ${consensusData.target_price?.toFixed(2)}
                  </span>
                </div>
              </div>

              {consensusData.current_price && consensusData.target_price && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '4px', marginTop: '10px',
                  fontSize: '12px', color: consensusData.target_price > consensusData.current_price ? '#10b981' : '#ef4444',
                  fontWeight: '700'
                }}>
                  {consensusData.target_price > consensusData.current_price ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  <span>
                    Consensus upside: {((consensusData.target_price - consensusData.current_price) / consensusData.current_price * 100).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>

            {/* BUY/HOLD/SELL Badge Panel */}
            <div className="glass-panel" style={{ padding: '20px', textAlign: 'left', border: `1px solid rgba(${isBuy ? '16, 185, 129' : (isSell ? '239, 68, 68' : '245, 158, 11')}, 0.25)` }}>
              <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: '700', display: 'block', marginBottom: '8px' }}>2026 하반기 컨센서스 의견</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  background: `linear-gradient(135deg, ${opColor} 0%, rgba(20,20,20,0.8) 100%)`,
                  padding: '12px 28px', borderRadius: '12px', color: '#ffffff',
                  fontSize: '32px', fontWeight: '900', letterSpacing: '1px',
                  boxShadow: `0 0 16px ${themeColors.glow}`
                }}>
                  {consensusData.opinion}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '13px', color: '#d1d5db', lineHeight: '1.5', margin: 0 }}>
                    {consensusData.summary}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Metrics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="glass-panel" style={{ padding: '16px', textAlign: 'left' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', display: 'block' }}>MARKET CAP</span>
                <span style={{ fontSize: '16px', fontWeight: '700', color: '#ffffff', display: 'block', marginTop: '4px' }}>
                  {formatMarketCap(consensusData.market_cap)}
                </span>
              </div>
              <div className="glass-panel" style={{ padding: '16px', textAlign: 'left' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', display: 'block' }}>P/E RATIO</span>
                <span style={{ fontSize: '16px', fontWeight: '700', color: '#ffffff', display: 'block', marginTop: '4px' }}>
                  {consensusData.pe_ratio ? `${consensusData.pe_ratio.toFixed(2)}x` : 'N/A'}
                </span>
              </div>
              <div className="glass-panel" style={{ padding: '16px', textAlign: 'left' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', display: 'block' }}>EPS (TTM)</span>
                <span style={{ fontSize: '16px', fontWeight: '700', color: '#ffffff', display: 'block', marginTop: '4px' }}>
                  {consensusData.eps ? `$${consensusData.eps.toFixed(2)}` : 'N/A'}
                </span>
              </div>
              <div className="glass-panel" style={{ padding: '16px', textAlign: 'left' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', display: 'block' }}>LAST UPDATED</span>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#9ca3af', display: 'block', marginTop: '6px' }}>
                  {new Date(consensusData.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>

          </div>

          {/* RIGHT: CHART & TABS VIEW */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Chart Panel */}
            <div className="glass-panel" style={{ padding: '20px', height: '320px', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px', color: '#f3f4f6' }}>
                  <BarChart2 size={16} color={themeColors.primary} />
                  Stock Price Chart (yfinance 1-Year History)
                </span>
                <span style={{ fontSize: '11px', color: '#6b7280' }}>Weekly Close Price ($)</span>
              </div>

              <div style={{ width: '100%', height: '240px' }}>
                {consensusData.price_history && consensusData.price_history.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={consensusData.price_history}>
                      <defs>
                        <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={themeColors.primary} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={themeColors.primary} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        stroke="#4b5563" 
                        fontSize={10}
                        tickLine={false}
                        dy={8}
                      />
                      <YAxis 
                        stroke="#4b5563" 
                        fontSize={10} 
                        domain={['auto', 'auto']}
                        tickLine={false}
                        dx={-8}
                        tickFormatter={(val) => `$${val}`}
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#12131c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                        labelStyle={{ color: '#9ca3af', fontSize: '10px' }}
                        itemStyle={{ color: '#ffffff', fontSize: '12px', fontWeight: '700' }}
                        formatter={(val) => [`$${val}`, 'Close']}
                      />
                      <Area type="monotone" dataKey="close" stroke={themeColors.primary} strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#6b7280', fontSize: '14px' }}>
                    No historical chart data available.
                  </div>
                )}
              </div>
            </div>

            {/* TAB CONTAINER */}
            <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '360px', overflow: 'hidden' }}>
              
              {/* Tab headers */}
              <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.08)', backgroundColor: 'rgba(10,11,18,0.4)' }}>
                {['Overview', 'Reports Summary', 'Agent Logs'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    style={{
                      padding: '14px 24px', background: 'none', border: 'none',
                      color: activeTab === tab ? '#ffffff' : '#6b7280',
                      fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                      borderBottom: activeTab === tab ? `2px solid ${themeColors.primary}` : '2px solid transparent',
                      transition: 'all 0.2s', outline: 'none'
                    }}
                  >
                    {tab === 'Overview' && <FileText size={13} style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline-block' }} />}
                    {tab === 'Reports Summary' && <Shield size={13} style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline-block' }} />}
                    {tab === 'Agent Logs' && <UserCheck size={13} style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline-block' }} />}
                    {tab === 'Overview' ? 'Consensus Analysis' : (tab === 'Reports Summary' ? 'PDF Reports Summary' : 'Agent WorkLogs')}
                  </button>
                ))}
              </div>

              {/* Tab content body */}
              <div style={{ padding: '24px', textAlign: 'left', overflowY: 'auto', flex: 1, maxHeight: '420px' }}>
                
                {/* TAB 1: OVERVIEW DETAILED ANALYSIS */}
                {activeTab === 'Overview' && (
                  <div style={{ animation: 'slideIn 0.3s ease-out' }}>
                    {renderMarkdown(consensusData.detailed_analysis)}
                  </div>
                )}

                {/* TAB 2: PDF REPORTS SUMMARY */}
                {activeTab === 'Reports Summary' && (
                  <div style={{ animation: 'slideIn 0.3s ease-out', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ borderLeft: `3px solid ${themeColors.primary}`, paddingLeft: '12px', marginBottom: '10px' }}>
                      <h3 style={{ margin: 0, fontSize: '15px', color: '#ffffff', fontWeight: '700' }}>수집된 기관 리서치 레포트 핵심 요약 (2026 H2)</h3>
                      <p style={{ margin: 0, fontSize: '11px', color: '#6b7280' }}>Chroma Vector DB에 색인 후 Upstage solar-pro를 기반으로 추출된 요약 정보입니다.</p>
                    </div>
                    <p style={{ color: '#d1d5db', fontSize: '14px', lineHeight: '1.6' }}>
                      본 분석은 SerpAPI를 통해 검색 수집하고 `data/pdfs/` 폴더에 저장한 Goldman Sachs, Morgan Stanley, JPMorgan 등의 Consensus Report 텍스트들을 Chroma Vector DB로 임베딩한 뒤, 2026년 하반기 전망에 대한 핵심 데이터들을 질의응답 방식으로 요약한 결과입니다.
                    </p>
                    <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', padding: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <span style={{ fontSize: '11px', color: themeColors.primary, fontWeight: '700', display: 'block', marginBottom: '6px' }}>RETRIEVED TARGET CONTEXT</span>
                      <p style={{ color: '#9ca3af', fontSize: '13px', margin: 0, fontStyle: 'italic', lineHeight: '1.5' }}>
                        "{consensusData.summary}"
                      </p>
                    </div>
                  </div>
                )}

                {/* TAB 3: AGENT LOGS */}
                {activeTab === 'Agent Logs' && (
                  <div style={{ animation: 'slideIn 0.3s ease-out' }}>
                    <div style={{ borderLeft: '3px solid #10b981', paddingLeft: '12px', marginBottom: '16px' }}>
                      <h3 style={{ margin: 0, fontSize: '15px', color: '#ffffff', fontWeight: '700' }}>Supervisor Multi-Agent Execution Log</h3>
                      <p style={{ margin: 0, fontSize: '11px', color: '#6b7280' }}>각 Agent(Researcher, Critic, Analyst, Developer)의 독립적 실행 추적 상태입니다.</p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {consensusData.agent_logs && consensusData.agent_logs.map((log, idx) => {
                        let badgeColor = '#6b7280';
                        let agentName = 'SYSTEM';
                        
                        if (log.includes('[Researcher]')) { badgeColor = '#fb7185'; agentName = 'Researcher'; }
                        else if (log.includes('[Critic]')) { badgeColor = '#60a5fa'; agentName = 'Critic'; }
                        else if (log.includes('[Analyst]')) { badgeColor = '#c084fc'; agentName = 'Analyst'; }
                        else if (log.includes('[Developer]')) { badgeColor = '#f472b6'; agentName = 'Developer'; }
                        else if (log.includes('[Supervisor]')) { badgeColor = '#34d399'; agentName = 'Supervisor'; }

                        return (
                          <div key={idx} style={{
                            display: 'flex', flexDirection: 'column', gap: '4px',
                            backgroundColor: 'rgba(255,255,255,0.02)', padding: '10px 14px',
                            borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{
                                fontSize: '10px', color: '#ffffff', backgroundColor: badgeColor,
                                padding: '2px 6px', borderRadius: '4px', fontWeight: '800', textTransform: 'uppercase'
                              }}>
                                {agentName}
                              </span>
                              <span style={{ fontSize: '10px', color: '#6b7280' }}>Step {idx + 1}</span>
                            </div>
                            <span style={{ fontSize: '13px', color: '#e5e7eb', fontFamily: 'monospace' }}>
                              {log}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>
            </div>

          </div>

        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', gap: '12px' }}>
          <AlertTriangle size={36} color="#fbbf24" />
          <span style={{ fontSize: '16px', color: '#9ca3af' }}>표시할 컨센서스 데이터가 없습니다. 상단의 '분석 실행' 버튼을 눌러 새로고침 하거나 데이터를 수집해 주세요.</span>
        </div>
      )}
      
      {/* Animations insertion style */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .spin-animation {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}

export default App;
