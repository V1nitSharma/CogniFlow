# CogniFlow: Agentic Retail Intelligence for Demand Forecasting and Smart Inventory Decisions

CogniFlow is an enterprise-grade retail intelligence platform designed for modern Fast-Moving Consumer Goods (FMCG) and grocery retail operations. It combines dynamic deep learning models (Temporal Fusion Transformers & XGBoost) with a collaborative multi-agent swarm to prevent stockouts, minimize carrying costs, and optimize inventory allocation.

---

## 🚀 Key Features

*   **Ensemble Demand Forecasting:** A hybrid 60-40 model coupling PyTorch **Temporal Fusion Transformers (TFT)** for probabilistic demand quantiles ($P_{10}$, $P_{50}$, $P_{90}$) and **XGBoost** for price-elasticity, discounts, and cyclic weekday seasonality.
*   **Multi-Agent Collaborative Network:** Six specialized agents (Scout, Demand, Inventory, Business Analyst, Anomaly, and Recommendation) running concurrent heuristics and data pipelines.
*   **Graph-Based Recommendations:** Unsupervised **Graph Neural Networks (GNN)** built on co-purchase history to generate dynamic combo bundles for overstocked items.
*   **Real-time Synchronization:** Transaction telemetry (sales and restocks) is streamed instantly from backend to frontend via **Server-Sent Events (SSE)**.
*   **Retail & Developer UI Views:** Toggle between technical jargon (*GNN model traversal*, *Quantile loss*) and retail-friendly terms (*Frequently bought together*, *Smart buying forecasts*).

---

## 📁 Repository Structure

```text
cogniflow/
├── backend/
│   ├── api/             # FastAPI routing and endpoints
│   ├── app/             # Application initialization, middleware, and config
│   ├── core/
│   │   ├── agents/      # Swarm agent definitions (Demand, Inventory, Analyst, Anomaly, etc.)
│   │   ├── ml_models/   # ML training and prediction pipelines (TFT, XGBoost, GNN)
│   │   └── orchestrator/# Orchestration pipeline executing multi-agent consensus
│   └── data_layer/      # DB schemas, models, and feature pipelines
├── frontend/
│   ├── src/
│   │   ├── components/  # Glassmorphic React dashboard panels
│   │   └── hooks/       # API integration layers
│   └── package.json
├── project_journal.md   # Chronological record of development and references
├── requirements.txt     # Python dependencies
└── run_training.py      # Script to retrain forecasting & GNN models
```

---

## 🛠️ Tech Stack & Requirements

### Backend Dependencies
*   Python 3.10+
*   FastAPI & Uvicorn
*   SQLAlchemy & PostgreSQL
*   PyTorch, PyTorch Lightning, & PyTorch Forecasting
*   XGBoost, Scikit-learn, Pandas, & Numpy
*   Redis (for cache management)

### Frontend Dependencies
*   React.js 18 (bootstrapped with React Scripts)
*   Recharts (chart visualization)
*   Framer Motion (smooth transitions/animations)
*   Lucide React (UI icons)

---

## ⚙️ Setup & Installation

### 1. Database Setup
Ensure you have **PostgreSQL** and **Redis** running locally. Create a database named `cogniflow` and update the connection details in the `.env` file at the project root:

```ini
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/cogniflow
REDIS_URL=redis://localhost:6379/0
PORT=8000
DEBUG=True
API_KEY=cogniflow_dev_secret_key
ALLOWED_ORIGINS=http://localhost:3000
```

### 2. Backend Setup
1. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On Unix/macOS:
   source venv/bin/activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Initialize the database and populate catalog tables:
   ```bash
   python -m backend.data_layer.database.init_db
   ```
4. Run the feature processing pipeline to construct SKU features:
   ```bash
   python run_scout.py
   ```
5. Run model training (this will train both the XGBoost+TFT forecasting models and the GNN recommendation graph):
   ```bash
   python run_training.py
   ```
6. Start the FastAPI backend server:
   ```bash
   uvicorn backend.app.main:app --reload --port 8000
   ```

### 3. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm start
   ```
4. Access the dashboard at [http://localhost:3000](http://localhost:3000).

---

## 📊 Evaluation & Verification

To verify database sanity and run integration tests:
```bash
pytest backend/tests/
```


