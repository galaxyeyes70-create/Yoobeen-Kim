const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { spawn } = require('child_process');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Resolve Project paths
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const DB_PATH = path.join(PROJECT_ROOT, 'data', 'consensus.db');

// Setup DB connection helper
function getDbConnection() {
  return new sqlite3.Database(DB_PATH, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
    if (err) {
      console.error('Failed to connect to consensus database:', err.message);
    }
  });
}

// Ensure database table is ready (failsafe)
const db = getDbConnection();
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS consensus_results (
      ticker TEXT PRIMARY KEY,
      name TEXT,
      sector TEXT,
      industry TEXT,
      market_cap REAL,
      current_price REAL,
      target_price REAL,
      pe_ratio REAL,
      eps REAL,
      opinion TEXT,
      summary TEXT,
      detailed_analysis TEXT,
      layout_config TEXT,
      price_history TEXT,
      agent_logs TEXT,
      updated_at TEXT
    )
  `);
});
db.close();

// Global state for active workflow
let currentRunStatus = {
  running: false,
  tickers: [],
  logs: [],
  startTime: null
};

// API: Get status of active analysis run
app.get('/api/status', (req, res) => {
  res.json(currentRunStatus);
});

// API: Trigger Multi-Agent consensus analysis
app.post('/api/analyze', (req, res) => {
  const { tickers } = req.body;
  if (!tickers || !Array.isArray(tickers) || tickers.length === 0) {
    return res.status(400).json({ error: 'Tickers must be a non-empty array.' });
  }

  if (currentRunStatus.running) {
    return res.status(400).json({ error: 'Analysis is already running.' });
  }

  const tickersList = tickers.map(t => t.trim().toUpperCase()).filter(Boolean);
  if (tickersList.length === 0) {
    return res.status(400).json({ error: 'No valid tickers provided.' });
  }

  currentRunStatus = {
    running: true,
    tickers: tickersList,
    logs: [`[Server] Starting Multi-Agent system for: ${tickersList.join(', ')}`],
    startTime: new Date().toISOString()
  };

  const scriptPath = path.join(PROJECT_ROOT, 'dev', 'backend', 'agent', 'multi_agent.py');
  const tickersArg = tickersList.join(',');

  console.log(`[Server] Spawning Python process: conda run -n kita python "${scriptPath}" "${tickersArg}"`);

  // Execute in the conda env "kita"
  const pythonProcess = spawn('conda', [
    'run',
    '-n',
    'kita',
    'python',
    scriptPath,
    tickersArg
  ], {
    cwd: PROJECT_ROOT,
    shell: true
  });

  pythonProcess.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(l => l.trim());
    lines.forEach(line => {
      console.log(`[Python Output] ${line}`);
      currentRunStatus.logs.push(line);
    });
  });

  pythonProcess.stderr.on('data', (data) => {
    const lines = data.toString().split('\n').filter(l => l.trim());
    lines.forEach(line => {
      console.warn(`[Python Warning/Error] ${line}`);
      // Do not append full traceback blocks to clean frontend logs unless meaningful
      if (!line.includes('site-packages') && !line.includes('import')) {
        currentRunStatus.logs.push(`[System Warning] ${line}`);
      }
    });
  });

  pythonProcess.on('close', (code) => {
    console.log(`[Server] Python process finished with exit code ${code}`);
    currentRunStatus.running = false;
    currentRunStatus.logs.push(`[Server] Workflow completed with code ${code}.`);
  });

  res.json({ message: 'Analysis triggered successfully', tickers: tickersList });
});

// API: Get list of all analyzed tickers
app.get('/api/tickers', (req, res) => {
  const localDb = getDbConnection();
  localDb.all('SELECT ticker, name, opinion, updated_at FROM consensus_results ORDER BY updated_at DESC', [], (err, rows) => {
    localDb.close();
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// API: Get consensus data for a specific ticker
app.get('/api/consensus/:ticker', (req, res) => {
  const ticker = req.params.ticker.toUpperCase();
  const localDb = getDbConnection();
  
  localDb.get('SELECT * FROM consensus_results WHERE ticker = ?', [ticker], (err, row) => {
    localDb.close();
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: `Ticker ${ticker} not found.` });
    }
    
    // Parse JSON columns
    try {
      row.layout_config = JSON.parse(row.layout_config || '{}');
      row.price_history = JSON.parse(row.price_history || '[]');
      row.agent_logs = JSON.parse(row.agent_logs || '[]');
    } catch (parseErr) {
      console.error('Failed to parse JSON columns for ticker', ticker, parseErr);
    }
    
    res.json(row);
  });
});

app.listen(PORT, () => {
  console.log(`[Server] Node.js consensus server running on port ${PORT}`);
});
