import os
import sys
import json
import sqlite3
import pandas as pd
from datetime import datetime

# Resolve workspace root (3 levels up from dev/backend/agent/multi_agent.py)
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
sys.path.insert(0, os.path.dirname(__file__))

# Import sub-agents and dirs
from agents import researcher_agent, critic_agent, analyst_agent, developer_agent, CSV_DIR

def setup_database():
    db_dir = os.path.join(PROJECT_ROOT, "data")
    os.makedirs(db_dir, exist_ok=True)
    db_path = os.path.join(db_dir, "consensus.db")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Create consensus table
    cursor.execute("""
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
    """)
    conn.commit()
    conn.close()
    return db_path

def save_to_db(db_path, ticker, financials, analysis, layout_config, price_history, logs):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    now_str = datetime.now().isoformat()
    
    cursor.execute("""
        INSERT OR REPLACE INTO consensus_results (
            ticker, name, sector, industry, market_cap, current_price, target_price,
            pe_ratio, eps, opinion, summary, detailed_analysis, layout_config, price_history, agent_logs, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        ticker.upper(),
        financials.get("name", ""),
        financials.get("sector", ""),
        financials.get("industry", ""),
        financials.get("market_cap", 0),
        financials.get("current_price", 0),
        analysis.get("target_price", 0),
        financials.get("pe_ratio", 0),
        financials.get("eps", 0),
        analysis.get("opinion", "HOLD"),
        analysis.get("summary", ""),
        analysis.get("detailed_analysis", ""),
        json.dumps(layout_config),
        json.dumps(price_history),
        json.dumps(logs),
        now_str
    ))
    
    conn.commit()
    conn.close()

def run_workflow(tickers_list):
    db_path = setup_database()
    print(f"[Supervisor] Database initialized at {db_path}")
    print(f"[Supervisor] Commencing Multi-Agent workflow for tickers: {tickers_list}")
    
    for ticker in tickers_list:
        ticker = ticker.strip().upper()
        if not ticker:
            continue
            
        logs = []
        logs.append(f"[Supervisor] --- STARTING WORKFLOW FOR {ticker} ---")
        
        try:
            # 1. Researcher Agent
            financials = researcher_agent(ticker, logs)
            
            # 2. Critic Agent
            critic_passed = critic_agent(ticker, logs)
            
            # 3. Analyst Agent
            analysis = analyst_agent(ticker, logs)
            
            # 4. Developer Agent
            layout = developer_agent(ticker, analysis.get("opinion", "HOLD"), logs)
            
            # Load price history from CSV to save in DB as JSON
            price_history = []
            price_csv = os.path.join(CSV_DIR, f"{ticker}_price.csv")
            if os.path.exists(price_csv):
                try:
                    df_price = pd.read_csv(price_csv)
                    # Use last 30 entries to keep it lightweight for chart visualization
                    df_chart = df_price.tail(30)
                    for _, row in df_chart.iterrows():
                        date_val = str(row.get("Date", ""))
                        if " " in date_val:
                            date_val = date_val.split(" ")[0]
                        price_history.append({
                            "date": date_val,
                            "close": round(float(row.get("Close", 0)), 2),
                            "high": round(float(row.get("High", 0)), 2),
                            "low": round(float(row.get("Low", 0)), 2),
                            "open": round(float(row.get("Open", 0)), 2)
                        })
                except Exception as e:
                    logs.append(f"[Supervisor] [Warning] Failed to format price history for chart: {str(e)}")
            
            # 5. Save results to DB
            logs.append(f"[Supervisor] Saving workflow results for {ticker} to database...")
            save_to_db(db_path, ticker, financials, analysis, layout, price_history, logs)
            logs.append(f"[Supervisor] --- WORKFLOW COMPLETED SUCCESSFULLY FOR {ticker} ---")
            print(f"[Supervisor] Ticker {ticker} processed successfully.")
            
        except Exception as e:
            err_msg = f"[Supervisor] [ERROR] Workflow crashed for {ticker}: {str(e)}"
            logs.append(err_msg)
            print(err_msg)
            # Save partial/error status to database so the UI can display the error logs
            try:
                save_to_db(
                    db_path=db_path,
                    ticker=ticker,
                    financials={"name": f"{ticker} (Workflow Error)"},
                    analysis={"opinion": "HOLD", "summary": "An error occurred during multi-agent consensus analysis.", "detailed_analysis": f"Error Details: {str(e)}"},
                    layout_config={"theme": {"primary": "#EF4444", "secondary": "#DC2626", "glow": "rgba(239, 68, 68, 0.1)", "gradient": "linear-gradient(135deg, #EF4444 0%, #DC2626 100%)"}, "emphasis_widget": "ErrorCard", "chart_type": "LineChart", "show_dividend_tracker": False, "tab_order": ["Overview", "Agent Logs"]},
                    price_history=[],
                    logs=logs
                )
            except Exception as db_ex:
                print(f"[Supervisor] Failed to save error status to DB: {str(db_ex)}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python multi_agent.py <ticker1,ticker2,ticker3>")
        sys.exit(1)
        
    tickers_arg = sys.argv[1]
    tickers = [t.strip() for t in tickers_arg.split(",") if t.strip()]
    
    run_workflow(tickers)
