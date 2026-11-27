# SentinelRisk — Fraud Detection & Financial Risk Analytics System

A full-stack **Fraud Detection & Financial Risk Analytics System** built with **Python, Flask, Pandas, NumPy, Scikit-learn, PostgreSQL, React.js, Tailwind CSS, and Recharts**.

Designed to showcase practical **Data Analytics, Exploratory Data Analysis (EDA), Statistical Anomaly Detection, Data Preprocessing, and Interactive Visualization** in a dark-navy enterprise fintech interface.

---

## Key Features

1. **Executive Risk & Fraud Dashboard**
   - 6 live KPI cards: Total Transactions, Total Volume, Suspicious Transactions, Fraud/Risk Rate (%), Suspicious Amount, and Legitimate Transactions.
   - 7 interactive Recharts visualizations powered by actual database records:
     - Monthly Transaction Trends (Area Chart)
     - Fraud vs. Legitimate Split (Donut Chart)
     - Fraud Detection Rate Trends (Line Chart)
     - Transaction Amount Distribution (Stacked Bar Chart)
     - Fraud by Transaction Type (Horizontal Bar Chart)
     - Suspicious Activity by Location (Horizontal Bar Chart)
     - High-Risk Transaction Patterns (Indicator Breakdown)
   - Working filters for Month, Transaction Type, Location, and Status.

2. **Transaction Analysis Module**
   - Searchable, filterable, sortable, and paginated transaction table.
   - Filter by Transaction ID / Customer ID / Merchant, Transaction Type, Status, and Min/Max Amount.
   - Sort by Date and Amount, and inspect any transaction in a detailed modal.

3. **Statistical & Behavioral Anomaly Detection**
   - **IQR & Z-Score Outlier Detection** for unusually high transaction amounts.
   - **Velocity / Rapid Frequency Checks** for burst transactions within short intervals.
   - **Off-Peak Timing Analysis** (00:00–04:59 UTC high-value activity).
   - **Location Deviation** comparing against a customer's modal baseline location.
   - **Multivariate Isolation Forest** (`scikit-learn`) across amount, hour, and customer frequency.
   - Clear, human-readable explanations for every flagged transaction—treating anomalies as potential risk indicators rather than automatically confirmed fraud.

4. **CSV Data Upload & Preprocessing Pipeline**
   - Upload custom transaction CSV files (`append` or `replace` mode).
   - Automated column validation, missing value detection, duplicate removal, and type validation.
   - Displays a Data Quality Report, 10-row dataset preview, and ingestion history.
   - Downloadable sample CSV template.

5. **Automated Insights & Reports**
   - Automatically answers key analytical questions (highest-risk transaction type, unusual amount thresholds, suspicious percentage, peak month, top risk indicators).
   - Generates prioritized business recommendations.
   - One-click CSV export for full or suspicious-only reports.

6. **Standalone Python EDA Script**
   - `dataset/generate_eda_charts.py` uses Pandas, NumPy, Matplotlib, and Seaborn to generate static analytical charts in `dataset/eda_outputs/`.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Recharts, Lucide React, Axios, React Router DOM
- **Backend:** Python, Flask, Flask-CORS, SQLAlchemy
- **Data Analytics:** Pandas, NumPy, Scikit-learn, Matplotlib, Seaborn
- **Database:** PostgreSQL (`backend/schema.sql`)

---

## Project Structure

```
fraud-detection-system/
├── backend/
│   ├── app.py                  # Flask REST API
│   ├── config.py               # Environment configuration
│   ├── db.py                   # SQLAlchemy database setup
│   ├── models.py               # ORM models (Transaction, UploadBatch)
│   ├── schema.sql              # PostgreSQL DDL schema & indexes
│   ├── analytics_engine.py     # Statistical & IsolationForest anomaly engine
│   ├── data_processor.py       # CSV validation, cleaning & deduplication
│   ├── seed_data.py            # Realistic dataset generator & DB seeder
│   ├── requirements.txt        # Python dependencies
│   └── .env.example            # Environment variables template
├── frontend/
│   ├── src/
│   │   ├── components/         # Sidebar, KpiCard, StatusBadge, TransactionModal
│   │   ├── pages/              # Dashboard, Transactions, AnomalyAnalysis, DataUpload, InsightsReports
│   │   ├── services/api.js     # Axios API client
│   │   ├── App.jsx
│   │   └── index.css
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── dataset/
│   ├── sample_transactions.csv # Sample financial transactions dataset
│   └── generate_eda_charts.py  # Matplotlib/Seaborn EDA script
├── .gitignore
└── README.md
```

---

## Setup & Execution Instructions

### 1. Database Setup (PostgreSQL)
Create a PostgreSQL database named `fraud_analytics` and run the schema:
```powershell
psql -U postgres -c "CREATE DATABASE fraud_analytics;"
psql -U postgres -d fraud_analytics -f backend/schema.sql
```
Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL` with your PostgreSQL credentials.
*(For quick local testing without a running PostgreSQL server, set `USE_SQLITE_FALLBACK=true` in `backend/.env`.)*

### 2. Backend Setup (Python & Flask)
```powershell
cd backend
pip install -r requirements.txt
python seed_data.py
python app.py
```
The Flask API will start at `http://localhost:5000`.

### 3. Frontend Setup (React & Vite)
Open a new terminal:
```powershell
cd frontend
npm install
npm run dev
```
The dashboard will open at `http://localhost:5173`.

### 4. Standalone Python EDA (Optional)
```powershell
cd dataset
python generate_eda_charts.py
```
Generates distribution and hourly activity charts inside `dataset/eda_outputs/`.
