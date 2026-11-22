<<<<<<< HEAD
# FraudGuard — AI-Powered Fraud Detection System

![Python](https://img.shields.io/badge/Python-3.11+-blue?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green?logo=fastapi)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.5.2-orange?logo=scikit-learn)
![SQLite](https://img.shields.io/badge/SQLite-3-lightblue?logo=sqlite)
![License](https://img.shields.io/badge/License-MIT-yellow)

FraudGuard is a production-ready, real-time transaction fraud detection system built with **FastAPI** and **scikit-learn**. It trains genuine ML models on realistic synthetic data, persists everything to SQLite, and exposes a rich REST API consumed by a React dashboard.

---

## 🚀 Features

- **Real ML Training** — Logistic Regression + Random Forest (+ optional XGBoost), with GridSearchCV hyperparameter tuning and SMOTE oversampling
- **Live Predictions** — Single and batch transaction scoring with risk score (0–100), verdict, and human-readable reasons
- **Dashboard KPIs** — Total transactions, fraud rate, revenue at risk, high-risk count, trend charts
- **Alert Management** — Auto-generated alerts for detected fraud, with resolve/dismiss workflows
- **CSV Upload & Export** — Bulk import transactions; export filtered data as CSV
- **Synthetic Data Generator** — Generates realistic transactions at any scale

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| API Framework | FastAPI 0.115 |
| ML | scikit-learn 1.5.2, imbalanced-learn, (optional) XGBoost |
| Database | SQLite via SQLAlchemy 2.0 |
| Validation | Pydantic v2 |
| Data Processing | pandas, numpy |
| Server | Uvicorn (ASGI) |

---

## ⚙️ Setup

### 1. Prerequisites
- Python 3.11 or higher
- pip

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

> **Optional:** Install XGBoost for a third candidate model:
> ```bash
> pip install xgboost
> ```

### 3. Seed the database and train models

```bash
python backend/seed.py
```

This will:
- Create `backend/fraudguard.db` with 300 synthetic transactions
- Generate alerts for all detected fraud cases
- Train Logistic Regression + Random Forest models (saved to `backend/models/`)

For more transactions:
```bash
python backend/seed.py --n 1000
```

### 4. Start the API server

```bash
uvicorn backend.main:app --reload --port 8000
```

API is now available at **http://localhost:8000**

Interactive Swagger docs: **http://localhost:8000/docs**

---

## 📡 API Endpoints

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |

### Transactions — `/api/transactions`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transactions` | Paginated list with filters |
| GET | `/api/transactions/{id}` | Single transaction detail |
| POST | `/api/transactions/upload-csv` | Bulk CSV import |
| POST | `/api/transactions/generate` | Generate N synthetic transactions |
| GET | `/api/transactions/export/csv` | Export filtered data as CSV |

### Predictions — `/api/predict`
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/predict/single` | Score one transaction |
| POST | `/api/predict/batch` | Score up to 500 transactions |
| GET | `/api/predict/model-info` | Active model info |

### Dashboard — `/api/dashboard`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | KPI statistics |
| GET | `/api/dashboard/charts` | All chart data |

### Alerts — `/api/alerts`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/alerts` | List alerts with filters |
| GET | `/api/alerts/stats` | Alert counts by severity |
| POST | `/api/alerts/{id}/resolve` | Resolve an alert |
| POST | `/api/alerts/{id}/dismiss` | Dismiss an alert |
| DELETE | `/api/alerts/clear-resolved` | Delete all resolved alerts |

### ML Model — `/api/ml`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/ml/status` | Model training status |
| GET | `/api/ml/metrics` | Evaluation metrics (accuracy, F1, ROC-AUC, etc.) |
| POST | `/api/ml/retrain` | Retrain on DB data or synthetic fallback |

---

## 🗄️ Dataset

The seed script generates realistic synthetic transactions using a probabilistic model that considers:

| Feature | Description |
|---------|-------------|
| `amount` | Transaction value (varies by category) |
| `category` | Merchant category (12 types) |
| `location` | Country of origin (risk-stratified) |
| `new_device` | Whether an unrecognised device was used |
| `vpn` | Whether a VPN/proxy was detected |
| `velocity` | Number of transactions in the last hour |
| `account_age` | Age of the account in days |
| `hour` | Hour of day the transaction occurred |

**Fraud rate:** ~12% (intentionally imbalanced, mitigated by SMOTE / `class_weight='balanced'`)

---

## 📊 Model Performance (Typical)

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
|-------|----------|-----------|--------|----|---------|
| Logistic Regression | ~87% | ~78% | ~74% | ~76% | ~0.93 |
| **Random Forest** | **~94%** | **~91%** | **~82%** | **~86%** | **~0.97** |
| XGBoost (optional) | ~95% | ~92% | ~84% | ~88% | ~0.98 |

> Actual values depend on the random seed and training data size. Run `/api/ml/metrics` to see live computed values.

---

## 📸 Screenshots

> _Add screenshots of the React dashboard here_

---

## 📁 Project Structure

```
Fraud Detection System/
├── backend/
│   ├── main.py              # FastAPI app & lifespan
│   ├── database.py          # SQLAlchemy models & session
│   ├── models.py            # Pydantic schemas
│   ├── ml_engine.py         # ML training & prediction
│   ├── seed.py              # Database seeder
│   ├── models/              # Saved model files (.pkl)
│   └── routers/
│       ├── transactions.py
│       ├── predictions.py
│       ├── dashboard.py
│       ├── alerts.py
│       └── ml.py
├── requirements.txt
└── README.md
```

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
=======
🛡️💳 Fraud Detection System

Detect Suspicious Transactions. Protect Every Payment. 🚨

🌟 Project Overview

Fraud Detection System is a smart, data-driven application designed to identify potentially fraudulent transactions and distinguish them from legitimate financial activities.

The project analyzes transaction patterns and applies Machine Learning and Data Analysis techniques to detect suspicious behavior. By transforming transaction data into meaningful predictions, the system demonstrates how intelligent technology can help improve financial security, risk management, and fraud prevention.

💡 The goal is simple: Detect the unusual before it becomes a loss.

🔍 What This System Does
🧩 Feature	🎯 Purpose
💳 Transaction Analysis	Examines transaction-related information
🚨 Fraud Detection	Identifies potentially suspicious transactions
🧹 Data Preprocessing	Cleans and prepares data for analysis
🤖 ML Prediction	Classifies transactions based on learned patterns
📊 Performance Analysis	Evaluates model prediction performance
📈 Data Visualization	Presents patterns and insights clearly
🧠 Detection Pipeline
📂 Transaction Data
        ↓
🧹 Data Cleaning
        ↓
⚙️ Data Preprocessing
        ↓
🔎 Feature Analysis
        ↓
🤖 Machine Learning Model
        ↓
📊 Model Evaluation
        ↓
🚨 Fraud / ✅ Legitimate
🛠️ Tech Stack

🐍 Python
🐼 Pandas • 🔢 NumPy • 🤖 Scikit-learn
📊 Matplotlib • 🎨 Seaborn

🌐 Web Technologies

HTML5 • CSS3 • JavaScript

💻 Development Tools

VS Code • Jupyter Notebook / Google Colab
Git • GitHub

📈 Key Highlights

✨ Analyzes transaction data to identify suspicious patterns
✨ Applies data preprocessing and feature analysis
✨ Uses Machine Learning for fraud classification
✨ Evaluates model performance using important metrics
✨ Provides clear Fraudulent / Legitimate predictions
✨ Combines Machine Learning with a user-friendly web interface

💼 Real-World Applications

🏦 Banking & Financial Services
💳 Credit & Debit Card Transactions
🛒 E-Commerce Payments
📱 Digital Wallets & Online Payments
🔐 Financial Risk Management

🚀 Future Scope

🔹 Real-time transaction monitoring
🔹 Advanced models such as Random Forest & XGBoost
🔹 Deep Learning-based fraud detection
🔹 Real-time fraud alerts
🔹 Cloud deployment
🔹 Integration with payment APIs

🎯 Project Vision

“Turn transaction data into intelligent protection.”

This project showcases the practical use of Machine Learning, Data Science, and Web Technologies to address a real-world financial security problem.

🛡️ Detect → Analyze → Predict → Protect 🚀
>>>>>>> e4cd06c647c3ec73a20feac080b2b9190d7d7f4b
