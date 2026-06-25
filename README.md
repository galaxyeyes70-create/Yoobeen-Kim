# 📊 Multi-Agent Consensus Analysis Dashboard (2026 H2)

이 프로젝트는 특정 기업들의 2026 하반기 시장 컨센서스를 다중 에이전트(Multi-Agent) 시스템으로 분석하고, 그 결과를 실시간 반응형 차트와 에이전트 작업 로그를 포함한 프리미엄 PC 대시보드로 시각화하는 웹 애플리케이션입니다.

---

## 📌 프로젝트 진행 상황 (Progress Summary)

- [x] **개발 환경 구축**: Node.js & React Frontend 및 Python conda 환경 연동 완료.
- [x] **다중 에이전트 아키텍처 (Supervisor Pattern) 구현**:
  - **Supervisor**: 전체 워크플로우 제어 및 에이전트 간 트랜잭션 수집.
  - **Researcher**: `yfinance` 주가/재무 데이터 수집 및 `SerpAPI` 기반 2026 하반기 컨센서스 레포트 수집.
  - **Critic**: 수집된 레포트가 해당 종목과 관련이 있고 2026년 타겟 기간에 맞는지 유효성 검증.
  - **Analyst**: 수집 데이터 기반 `Chroma` Vector DB 색인 및 Upstage `solar-pro` LLM을 이용해 최종 BUY/HOLD/SELL 투자의견 판단 및 상세 레포트 생성.
  - **Developer**: 투자의견에 기반한 동적 UI 컬러 테마 및 컴포넌트 배치 레이아웃 설계.
- [x] **로컬 테스트용 시뮬레이션 폴백 통합**: API 키 미설정 또는 네트워크 에러 시 양질의 모의 데이터를 자동 생성하여 무중단 테스트 가능하도록 조치.
- [x] **Express Backend Server 구축**: SQLite Database 연동을 통해 데이터 영속성을 확보하고 Python 프로세스 비동기 스폰 및 실시간 로그 스트리밍 구현.
- [x] **React Frontend Dashboard 개발**: Vite + Recharts 기반 고해상도 PC 전용 대시보드 화면 설계 및 다중 탭을 통한 정보 구조화 완료.
- [x] **통합 검증 및 클리닝 작업**: 브라우저 검증 시나리오 테스트 및 중복 캐시 디렉토리 클리닝 완료.

---

## 🛠️ 구현 환경 (Implementation Environment)

### Frontend (프론트엔드)
- **Framework**: `React.js` (Vite 번들러)
- **Styling**: `Vanilla CSS` (고급 다크 테마 및 글래스모피즘 효과)
- **Chart**: `Recharts` (주가 히스토리 가시화)
- **Icons**: `Lucide React` (벡터 아이콘 에셋)
- **Port**: `http://localhost:5173`

### Backend & Database (백엔드 및 DB)
- **Runtime**: `Node.js` (Express.js)
- **Database**: `SQLite3` (데이터 영속 보관)
- **Process Orchestration**: Node Child Process (`spawn`)를 통한 Python 에이전트 제어
- **Port**: `http://localhost:5000`

### Multi-Agent Engine (에이전트 엔진)
- **Runtime**: Python 3.10.20 (Conda Environment: `kita`)
- **LLM / Embedding**: Upstage AI (`solar-pro` / `solar-embedding-1-large`)
- **Framework**: `LangChain` v1.0 & `Chroma` Vector Database
- **Search Tool**: `SerpAPI` (Google Search engine)
- **Finance Tool**: `yfinance` (실시간 및 역사적 주가 데이터)

---

## 🎨 디자인 컴포넌트 & UI 구조 (Design Components)

본 대시보드는 PC 화면 크기에 최적화된 **Premium Cyberpunk Dark Style** 디자인 시스템을 채택하였습니다.

1. **상단 컨트롤 바 (Top Header Panel)**:
   - 분석 결과가 저장된 종목을 조회하는 커스텀 Drop-down 버튼.
   - 분석할 종목 3개를 쉼표로 입력(예: `AAPL, MSFT, GOOGL`)하여 실시간 멀티에이전트 분석을 요청하는 제어창 탑재.
2. **종목 프로필 및 현재가 (Stock Title Glass Panel)**:
   - 로고 느낌의 텍스트 에셋과 함께 섹터, 산업 정보 가시화.
   - 현재가 대비 에이전트가 제시한 목표가(Target Price) 및 기대 수익률(Upside %) 실시간 표시.
3. **컨센서스 판단 배지 (Consensus Opinion Badge)**:
   - 투자의견에 따라 **초록색 Glow(BUY)**, **노란색 Glow(HOLD)**, **붉은색 Glow(SELL)** 디자인이 다이내믹하게 렌더링되며, Analyst 에이전트의 요약 메시지를 강조하여 배치.
4. **인터랙티브 주가 차트 (yfinance Area Chart)**:
   - `Recharts` 라이브러리를 활용해 그라데이션 영역 채우기(Area Chart) 및 커스텀 호버 툴팁이 가미된 1개년 주가 추이 시각화.
5. **정보 구조화 탭 컨트롤 (Tab Control)**:
   - **탭 1: 상세 분석 레포트 (Consensus Analysis)**: Analyst 에이전트가 작성한 투자 핵심 포인트 및 마진 전망 등의 마크다운 레포트를 가독성 높게 출력.
   - **탭 2: PDF 레포트 요약 (PDF Reports Summary)**: Chroma Vector DB에서 추출된 2026 하반기 레포트 파편과 원본 출처 명시.
   - **탭 3: 에이전트 실행 로그 (Agent WorkLogs)**: Supervisor, Researcher, Critic, Analyst, Developer 각 서브 에이전트들이 수행한 실시간 태스크 로그를 단말기(Console) 스타일로 로깅하여 신뢰성 증대.

---

## 📂 폴더 구조 (Directory Structure)

```text
day7_practice/
├── .env                  # API 키 (UPSTAGE_API_KEY, SERPAPI_KEY) 설정
├── .gitignore            # Git 관리 배제 파일 설정
├── README.md             # 프로젝트 개요 및 실행 문서 (본 파일)
├── data/                 # 통합 데이터 보관소
│   ├── consensus.db      # SQLite 데이터베이스
│   ├── csvs/             # yfinance 주가 및 재무 CSV 캐시
│   └── pdfs/             # SerpAPI로 수집된 분석 보고서 텍스트 캐시
└── dev/
    ├── backend/          # Express API 서버
    │   ├── server.js     # 백엔드 진입점 및 API 라우팅
    │   ├── package.json  # 백엔드 의존성 설정
    │   └── agent/        # Python Multi-Agent 소스코드
    │       ├── agents.py       # 서브 에이전트 및 도구 정의
    │       └── multi_agent.py  # 수퍼바이저 및 SQLite 저장소 연동
    └── frontend/         # Vite React 프론트엔드
        ├── package.json
        ├── index.html
        └── src/
            ├── main.jsx
            ├── App.jsx   # 대시보드 컴포넌트 및 로직
            └── index.css # 디자인 시스템 스타일 토큰
```

---

## 🚀 실행 방법 (How to Run)

### 1. API 키 설정
루트 디렉토리의 `.env` 파일을 열어 Upstage 및 SerpAPI 키를 입력합니다.
```env
UPSTAGE_API_KEY=your_actual_upstage_api_key
SERPAPI_KEY=your_actual_serpapi_key
```

### 2. 백엔드 서버 실행
```bash
cd dev/backend
npm install
node server.js
```
*백엔드 서버는 `http://localhost:5000` 포트에서 실행됩니다.*

### 3. 프론트엔드 서버 실행
새 터미널을 열고 아래 명령을 실행합니다.
```bash
cd dev/frontend
npm install
npm run dev
```
*브라우저에서 `http://localhost:5173`로 접속하여 대시보드를 사용하실 수 있습니다.*
