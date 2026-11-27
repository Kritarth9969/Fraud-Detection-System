import json
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler


HIGH_RISK_TYPES = {"WIRE_TRANSFER", "CASH_OUT", "CRYPTO_PURCHASE"}


def analyze_transactions_df(df: pd.DataFrame) -> pd.DataFrame:
    """
    Run statistical, behavioral, and basic IsolationForest anomaly detection
    on a transactions DataFrame.

    Returns the DataFrame enriched with:
      - is_suspicious (bool)
      - risk_score (float 0-100)
      - risk_level (str: Low, Medium, High, Critical)
      - anomaly_flags (JSON string list)
      - anomaly_explanation (str)
    """
    if df.empty:
        return df

    work = df.copy()
    work["transaction_date"] = pd.to_datetime(work["transaction_date"], utc=True, errors="coerce")
    work["amount"] = pd.to_numeric(work["amount"], errors="coerce").fillna(0.0)
    work["hour"] = work["transaction_date"].dt.hour.fillna(12).astype(int)

    # 1. Statistical Amount Metrics (Mean, Std, IQR)
    mean_amt = float(work["amount"].mean())
    std_amt = float(work["amount"].std(ddof=0)) or 1.0
    median_amt = float(work["amount"].median())
    q1 = float(work["amount"].quantile(0.25))
    q3 = float(work["amount"].quantile(0.75))
    iqr = q3 - q1
    iqr_upper = q3 + 1.5 * iqr if iqr > 0 else mean_amt * 2.5

    work["z_score"] = (work["amount"] - mean_amt) / std_amt

    # 2. Customer Transaction Frequency & Rapid Velocity
    cust_counts = work.groupby("customer_id")["transaction_id"].transform("count")
    work["cust_tx_count"] = cust_counts

    work = work.sort_values(["customer_id", "transaction_date"]).reset_index(drop=True)
    work["prev_tx_time"] = work.groupby("customer_id")["transaction_date"].shift(1)
    work["mins_since_prev"] = (
        (work["transaction_date"] - work["prev_tx_time"]).dt.total_seconds() / 60.0
    ).fillna(9999.0)

    # 3. Customer Usual (Modal) Location
    def _mode_or_first(series):
        m = series.mode()
        return m.iloc[0] if not m.empty else series.iloc[0]

    usual_loc = work.groupby("customer_id")["location"].transform(_mode_or_first)
    work["usual_location"] = usual_loc

    # 4. Basic Multivariate Anomaly Detection (Isolation Forest)
    iso_flags = np.zeros(len(work), dtype=bool)
    if len(work) >= 15:
        features = work[["amount", "hour", "cust_tx_count"]].fillna(0).values
        scaler = StandardScaler()
        scaled = scaler.fit_transform(features)
        iso = IsolationForest(contamination=0.08, random_state=42)
        preds = iso.fit_predict(scaled)
        iso_flags = preds == -1

    # 5. Evaluate each transaction with transparent, explainable indicators
    flags_col = []
    explanations_col = []
    scores_col = []
    levels_col = []
    suspicious_col = []

    for idx, row in work.iterrows():
        flags = []
        reasons = []
        score = 0.0

        amt = float(row["amount"])
        z = float(row["z_score"])
        hr = int(row["hour"])
        tx_type = str(row["transaction_type"]).upper()
        mins_prev = float(row["mins_since_prev"])
        tx_count = int(row["cust_tx_count"])
        loc = str(row["location"])
        usual = str(row["usual_location"])

        # Indicator A: Unusually High Transaction Amount (Z-score or IQR outlier)
        if z > 2.5 or amt > iqr_upper:
            flags.append("HIGH_AMOUNT_OUTLIER")
            reasons.append(
                f"Amount (${amt:,.2f}) exceeds statistical upper bound (${iqr_upper:,.2f}, Z-score {z:.2f})"
            )
            score += 35.0 if z <= 4.0 else 45.0

        # Indicator B: Unusual Transaction Frequency / Rapid Velocity
        if mins_prev <= 15.0:
            flags.append("RAPID_TRANSACTION_VELOCITY")
            reasons.append(
                f"Rapid repeat transaction within {mins_prev:.1f} minutes for customer {row['customer_id']}"
            )
            score += 28.0
        elif tx_count >= 6:
            flags.append("HIGH_FREQUENCY_ACTIVITY")
            reasons.append(
                f"Elevated customer transaction frequency ({tx_count} transactions recorded)"
            )
            score += 18.0

        # Indicator C: Unusual Transaction Timing (Late-night elevated spend)
        if 0 <= hr <= 4 and amt > max(median_amt * 2.0, 500.0):
            flags.append("UNUSUAL_HOUR_ACTIVITY")
            reasons.append(
                f"High-value activity (${amt:,.2f}) during off-peak hours ({hr:02d}:00 UTC)"
            )
            score += 22.0

        # Indicator D: Location Deviation
        if tx_count >= 2 and loc != usual:
            flags.append("LOCATION_ANOMALY")
            reasons.append(
                f"Location '{loc}' differs from customer's usual location '{usual}'"
            )
            score += 22.0

        # Indicator E: High-Risk Transaction Type with Elevated Amount
        if tx_type in HIGH_RISK_TYPES and amt > max(median_amt * 2.2, 1000.0):
            flags.append("HIGH_RISK_CHANNEL")
            reasons.append(
                f"Elevated amount via higher-risk channel ({tx_type.replace('_', ' ').title()})"
            )
            score += 20.0

        # Indicator F: Multivariate Statistical Outlier (Isolation Forest)
        if iso_flags[idx]:
            flags.append("STATISTICAL_PATTERN_ANOMALY")
            reasons.append(
                "Multivariate pattern outlier detected across amount, timing, and frequency"
            )
            score += 20.0

        score = min(round(score, 2), 100.0)
        is_susp = score >= 30.0 or len(flags) >= 2

        if score >= 75:
            level = "Critical"
        elif score >= 50:
            level = "High"
        elif score >= 30:
            level = "Medium"
        else:
            level = "Low"

        flags_col.append(json.dumps(flags))
        explanations_col.append(
            "; ".join(reasons) if reasons else "Transaction falls within normal statistical bounds."
        )
        scores_col.append(score)
        levels_col.append(level)
        suspicious_col.append(bool(is_susp))

    work["anomaly_flags"] = flags_col
    work["anomaly_explanation"] = explanations_col
    work["risk_score"] = scores_col
    work["risk_level"] = levels_col
    work["is_suspicious"] = suspicious_col

    return work


def compute_dashboard_analytics(df: pd.DataFrame) -> dict:
    """Compute all KPIs and chart series from actual DataFrame records."""
    if df.empty:
        return {
            "kpis": {
                "total_transactions": 0,
                "total_amount": 0.0,
                "suspicious_transactions": 0,
                "fraud_percentage": 0.0,
                "total_suspicious_amount": 0.0,
                "legitimate_transactions": 0,
                "avg_transaction_amount": 0.0,
                "max_transaction_amount": 0.0,
            },
            "fraud_vs_legitimate": [],
            "monthly_trends": [],
            "fraud_detection_trends": [],
            "amount_distribution": [],
            "fraud_by_type": [],
            "suspicious_by_location": [],
            "high_risk_patterns": [],
            "filter_options": {"types": [], "locations": [], "months": []},
        }

    work = df.copy()
    work["transaction_date"] = pd.to_datetime(work["transaction_date"], utc=True)
    work["month"] = work["transaction_date"].dt.strftime("%Y-%m")
    work["amount"] = pd.to_numeric(work["amount"], errors="coerce").fillna(0.0)
    work["is_suspicious"] = work["is_suspicious"].astype(bool)

    total_tx = int(len(work))
    total_amt = round(float(work["amount"].sum()), 2)
    susp_df = work[work["is_suspicious"]]
    legit_df = work[~work["is_suspicious"]]

    susp_count = int(len(susp_df))
    legit_count = int(len(legit_df))
    susp_amt = round(float(susp_df["amount"].sum()), 2)
    fraud_pct = round((susp_count / total_tx) * 100, 2) if total_tx > 0 else 0.0

    kpis = {
        "total_transactions": total_tx,
        "total_amount": total_amt,
        "suspicious_transactions": susp_count,
        "fraud_percentage": fraud_pct,
        "total_suspicious_amount": susp_amt,
        "legitimate_transactions": legit_count,
        "avg_transaction_amount": round(float(work["amount"].mean()), 2),
        "max_transaction_amount": round(float(work["amount"].max()), 2),
    }

    # 1. Fraud vs Legitimate
    fraud_vs_legit = [
        {"name": "Legitimate", "value": legit_count, "amount": round(float(legit_df["amount"].sum()), 2)},
        {"name": "Suspicious", "value": susp_count, "amount": susp_amt},
    ]

    # 2. Monthly Transaction Trends & 3. Fraud Detection Trends
    monthly_grp = work.groupby("month").agg(
        total_count=("transaction_id", "count"),
        total_amount=("amount", "sum"),
        suspicious_count=("is_suspicious", "sum"),
    ).reset_index().sort_values("month")

    monthly_trends = []
    fraud_detection_trends = []
    for _, r in monthly_grp.iterrows():
        tot = int(r["total_count"])
        susp = int(r["suspicious_count"])
        legit = tot - susp
        rate = round((susp / tot) * 100, 2) if tot > 0 else 0.0
        monthly_trends.append({
            "month": r["month"],
            "total": tot,
            "legitimate": legit,
            "suspicious": susp,
            "amount": round(float(r["total_amount"]), 2),
        })
        fraud_detection_trends.append({
            "month": r["month"],
            "suspicious": susp,
            "fraudRate": rate,
        })

    # 4. Transaction Amount Distribution (Buckets)
    bins = [0, 100, 500, 1500, 5000, 15000, float("inf")]
    labels = ["$0-100", "$100-500", "$500-1.5K", "$1.5K-5K", "$5K-15K", "$15K+"]
    work["amount_bucket"] = pd.cut(work["amount"], bins=bins, labels=labels, include_lowest=True)
    bucket_grp = work.groupby("amount_bucket", observed=False).agg(
        total=("transaction_id", "count"),
        suspicious=("is_suspicious", "sum"),
    ).reset_index()
    amount_distribution = [
        {
            "range": str(r["amount_bucket"]),
            "legitimate": int(r["total"]) - int(r["suspicious"]),
            "suspicious": int(r["suspicious"]),
        }
        for _, r in bucket_grp.iterrows()
    ]

    # 5. Fraud by Transaction Type
    type_grp = work.groupby("transaction_type").agg(
        total=("transaction_id", "count"),
        suspicious=("is_suspicious", "sum"),
        suspicious_amount=("amount", lambda s: float(s[work.loc[s.index, "is_suspicious"]].sum())),
    ).reset_index().sort_values("suspicious", ascending=False)
    fraud_by_type = [
        {
            "type": r["transaction_type"].replace("_", " ").title(),
            "raw_type": r["transaction_type"],
            "total": int(r["total"]),
            "suspicious": int(r["suspicious"]),
            "legitimate": int(r["total"]) - int(r["suspicious"]),
            "suspicious_amount": round(float(r["suspicious_amount"]), 2),
        }
        for _, r in type_grp.iterrows()
    ]

    # 6. Suspicious Activity by Location
    loc_grp = work.groupby("location").agg(
        total=("transaction_id", "count"),
        suspicious=("is_suspicious", "sum"),
        suspicious_amount=("amount", lambda s: float(s[work.loc[s.index, "is_suspicious"]].sum())),
    ).reset_index().sort_values("suspicious", ascending=False).head(8)
    suspicious_by_location = [
        {
            "location": r["location"],
            "total": int(r["total"]),
            "suspicious": int(r["suspicious"]),
            "suspicious_amount": round(float(r["suspicious_amount"]), 2),
        }
        for _, r in loc_grp.iterrows()
    ]

    # 7. High-Risk Transaction Patterns (Anomaly Flag Breakdown)
    flag_counts = {}
    for raw_flags in work["anomaly_flags"].dropna():
        try:
            parsed = json.loads(raw_flags) if isinstance(raw_flags, str) else raw_flags
            for f in parsed:
                flag_counts[f] = flag_counts.get(f, 0) + 1
        except Exception:
            continue

    label_map = {
        "HIGH_AMOUNT_OUTLIER": "High Amount Outlier",
        "RAPID_TRANSACTION_VELOCITY": "Rapid Velocity",
        "HIGH_FREQUENCY_ACTIVITY": "High Frequency",
        "UNUSUAL_HOUR_ACTIVITY": "Unusual Hour (00-05h)",
        "LOCATION_ANOMALY": "Location Deviation",
        "HIGH_RISK_CHANNEL": "High-Risk Channel",
        "STATISTICAL_PATTERN_ANOMALY": "Multivariate Outlier",
    }
    high_risk_patterns = sorted(
        [{"pattern": label_map.get(k, k), "key": k, "count": v} for k, v in flag_counts.items()],
        key=lambda x: x["count"],
        reverse=True,
    )

    return {
        "kpis": kpis,
        "fraud_vs_legitimate": fraud_vs_legit,
        "monthly_trends": monthly_trends,
        "fraud_detection_trends": fraud_detection_trends,
        "amount_distribution": amount_distribution,
        "fraud_by_type": fraud_by_type,
        "suspicious_by_location": suspicious_by_location,
        "high_risk_patterns": high_risk_patterns,
        "filter_options": {
            "types": sorted(work["transaction_type"].unique().tolist()),
            "locations": sorted(work["location"].unique().tolist()),
            "months": sorted(work["month"].unique().tolist()),
        },
    }


def generate_insights_and_recommendations(df: pd.DataFrame) -> dict:
    """Auto-generate analytical findings and business recommendations from dataset."""
    if df.empty:
        return {"findings": [], "recommendations": [], "summary_metrics": {}}

    work = df.copy()
    work["transaction_date"] = pd.to_datetime(work["transaction_date"], utc=True)
    work["month"] = work["transaction_date"].dt.strftime("%Y-%m")
    work["amount"] = pd.to_numeric(work["amount"], errors="coerce").fillna(0.0)
    work["is_suspicious"] = work["is_suspicious"].astype(bool)

    total = len(work)
    susp_df = work[work["is_suspicious"]]
    legit_df = work[~work["is_suspicious"]]
    susp_pct = round((len(susp_df) / total) * 100, 2) if total else 0.0

    # 1. Transaction type with highest suspicious activity
    type_susp = (
        work.groupby("transaction_type")["is_suspicious"]
        .agg(["count", "sum"])
        .reset_index()
    )
    type_susp["rate"] = (type_susp["sum"] / type_susp["count"]) * 100
    top_type_row = type_susp.sort_values("sum", ascending=False).iloc[0]
    top_type_name = top_type_row["transaction_type"].replace("_", " ").title()

    # 2. Unusual amount patterns
    avg_legit = round(float(legit_df["amount"].mean()), 2) if not legit_df.empty else 0.0
    avg_susp = round(float(susp_df["amount"].mean()), 2) if not susp_df.empty else 0.0
    q3 = float(work["amount"].quantile(0.75))
    q1 = float(work["amount"].quantile(0.25))
    iqr_bound = round(q3 + 1.5 * (q3 - q1), 2)

    # 3. Month with highest suspicious activity
    month_susp = work.groupby("month")["is_suspicious"].sum().reset_index()
    top_month_row = month_susp.sort_values("is_suspicious", ascending=False).iloc[0]

    # 4. Top risk indicator
    flag_counts = {}
    for raw_flags in work["anomaly_flags"].dropna():
        try:
            parsed = json.loads(raw_flags) if isinstance(raw_flags, str) else raw_flags
            for f in parsed:
                flag_counts[f] = flag_counts.get(f, 0) + 1
        except Exception:
            continue
    top_flag = max(flag_counts.items(), key=lambda x: x[1])[0] if flag_counts else "HIGH_AMOUNT_OUTLIER"

    findings = [
        {
            "question": "Which transaction type has the highest suspicious activity?",
            "answer": f"{top_type_name} accounts for the highest volume of suspicious activity with {int(top_type_row['sum'])} flagged transactions ({top_type_row['rate']:.1f}% of its volume).",
            "metric": f"{int(top_type_row['sum'])} flagged",
        },
        {
            "question": "Which transaction amounts show unusual patterns?",
            "answer": f"Transactions above the IQR statistical threshold of ${iqr_bound:,.2f} show strong outlier behavior. Suspicious transactions average ${avg_susp:,.2f} compared to ${avg_legit:,.2f} for legitimate activity.",
            "metric": f">${iqr_bound:,.2f}",
        },
        {
            "question": "What percentage of transactions are suspicious?",
            "answer": f"{susp_pct}% of all analyzed transactions ({len(susp_df):,} out of {total:,}) triggered one or more statistical or behavioral risk indicators.",
            "metric": f"{susp_pct}%",
        },
        {
            "question": "Which months have higher suspicious activity?",
            "answer": f"{top_month_row['month']} recorded the peak suspicious volume with {int(top_month_row['is_suspicious'])} flagged transactions.",
            "metric": str(top_month_row["month"]),
        },
        {
            "question": "What are the major transaction risk indicators?",
            "answer": f"The most frequent anomaly indicator is {top_flag.replace('_', ' ').title()} ({flag_counts.get(top_flag, 0)} occurrences), followed by rapid transaction velocity and off-peak timing.",
            "metric": top_flag.replace("_", " ").title(),
        },
    ]

    recommendations = [
        {
            "title": f"Enforce Step-Up Verification on {top_type_name}",
            "priority": "High",
            "description": f"Require secondary verification (OTP or biometric confirmation) for {top_type_name} transactions exceeding ${iqr_bound:,.2f}.",
        },
        {
            "title": "Implement Velocity Rate Limiting",
            "priority": "High",
            "description": "Add automated cooling-off alerts when a single customer initiates 3+ transactions within a 15-minute window.",
        },
        {
            "title": "Off-Peak Hours Risk Monitoring",
            "priority": "Medium",
            "description": "Apply stricter amount thresholds between 00:00 and 05:00 UTC where high-value anomalies disproportionately occur.",
        },
        {
            "title": "Geo-Location Consistency Checks",
            "priority": "Medium",
            "description": "Prompt user confirmation when a transaction originates from a city/country different from the customer's established baseline location.",
        },
    ]

    return {
        "findings": findings,
        "recommendations": recommendations,
        "summary_metrics": {
            "total_transactions": total,
            "suspicious_count": len(susp_df),
            "suspicious_percentage": susp_pct,
            "avg_legitimate_amount": avg_legit,
            "avg_suspicious_amount": avg_susp,
            "iqr_upper_bound": iqr_bound,
            "top_risk_type": top_type_name,
            "peak_month": str(top_month_row["month"]),
        },
    }
