import os
import random
from datetime import datetime, timedelta, timezone
import numpy as np
import pandas as pd
from db import SessionLocal, init_db
from models import Transaction, UploadBatch
from analytics_engine import analyze_transactions_df


def generate_realistic_transactions(num_records: int = 600, seed: int = 42) -> pd.DataFrame:
    """
    Generate a realistic financial & credit card transaction dataset
    spanning 6 months with normal spending behavior plus realistic
    statistical & behavioral anomalies (high-amount outliers, rapid velocity,
    off-peak hours, and location deviations).
    """
    rng = np.random.default_rng(seed)
    random.seed(seed)

    transaction_types = ["POS_PURCHASE", "ONLINE_PAYMENT", "ATM_WITHDRAWAL", "WIRE_TRANSFER", "CASH_OUT", "CRYPTO_PURCHASE"]
    type_weights = [0.34, 0.28, 0.14, 0.10, 0.08, 0.06]

    payment_methods = ["Credit Card", "Debit Card", "Bank Transfer", "Digital Wallet", "Wire"]
    merchants = {
        "POS_PURCHASE": ["Amazon Retail", "Whole Foods Market", "Target Store", "Best Buy", "Starbucks", "Shell Station"],
        "ONLINE_PAYMENT": ["Apple Store", "Netflix", "Uber Eats", "Shopify Merchant", "Airbnb", "Delta Airlines"],
        "ATM_WITHDRAWAL": ["Chase ATM #402", "Bank of America ATM", "Citi ATM #118", "Wells Fargo ATM"],
        "WIRE_TRANSFER": ["Global FX Clearing", "Swift Intl Wire", "Apex Treasury", "Offshore Holdings"],
        "CASH_OUT": ["Western Union", "MoneyGram Express", "FastCash Kiosk", "Metro Currency Exchange"],
        "CRYPTO_PURCHASE": ["Coinbase Pro", "Kraken Exchange", "Binance Direct", "MoonPay Gateway"],
    }
    locations = ["New York, USA", "San Francisco, USA", "Chicago, USA", "London, UK", "Toronto, Canada", "Singapore", "Miami, USA", "Berlin, Germany"]

    customers = [f"CUST-{1000 + i}" for i in range(65)]
    customer_home = {c: random.choice(locations[:5]) for c in customers}

    end_date = datetime(2026, 11, 20, 18, 0, 0, tzinfo=timezone.utc)
    start_date = end_date - timedelta(days=180)

    rows = []
    for i in range(num_records):
        cust = random.choice(customers)
        tx_type = random.choices(transaction_types, weights=type_weights, k=1)[0]
        merchant = random.choice(merchants[tx_type])
        pm = "Credit Card" if tx_type in ["POS_PURCHASE", "ONLINE_PAYMENT"] else random.choice(payment_methods)

        # Normal log-normal spending distribution ($15 - $850 typical)
        base_amt = float(np.round(np.exp(rng.normal(4.8, 0.9)), 2))
        base_amt = max(12.0, min(base_amt, 3500.0))

        # Random timestamp during normal daytime/evening hours
        day_offset = random.randint(0, 179)
        hour = random.choices(range(24), weights=[1, 1, 1, 1, 1, 2, 4, 6, 8, 9, 10, 10, 10, 9, 9, 8, 8, 8, 7, 6, 5, 4, 3, 2], k=1)[0]
        minute = random.randint(0, 59)
        tx_time = start_date + timedelta(days=day_offset, hours=hour, minutes=minute)
        loc = customer_home[cust]
        dataset_label = 0

        # Inject realistic anomalous patterns (~8% of dataset)
        anomaly_roll = random.random()
        if anomaly_roll < 0.035:
            # High-amount outlier during off-peak hours
            base_amt = float(np.round(rng.uniform(4800, 18500), 2))
            tx_type = random.choice(["WIRE_TRANSFER", "CASH_OUT", "CRYPTO_PURCHASE"])
            merchant = random.choice(merchants[tx_type])
            tx_time = tx_time.replace(hour=random.randint(0, 4))
            dataset_label = 1
        elif anomaly_roll < 0.065:
            # Location deviation + elevated amount
            other_locs = [l for l in locations if l != customer_home[cust]]
            loc = random.choice(other_locs)
            base_amt = float(np.round(rng.uniform(2200, 7500), 2))
            dataset_label = 1

        rows.append({
            "transaction_id": f"TXN-{100000 + i}",
            "customer_id": cust,
            "transaction_date": tx_time.isoformat(),
            "amount": base_amt,
            "transaction_type": tx_type,
            "payment_method": pm,
            "merchant": merchant,
            "location": loc,
            "device_id": f"DEV-{abs(hash(cust)) % 900 + 100}",
            "dataset_label": dataset_label,
        })

    # Inject rapid velocity burst for 4 customers (3-4 transactions within 8 minutes)
    burst_customers = customers[:4]
    idx_counter = num_records
    for bc in burst_customers:
        burst_start = end_date - timedelta(days=random.randint(2, 25), hours=random.randint(1, 3))
        for j in range(3):
            tx_time = burst_start + timedelta(minutes=j * 3)
            rows.append({
                "transaction_id": f"TXN-{100000 + idx_counter}",
                "customer_id": bc,
                "transaction_date": tx_time.isoformat(),
                "amount": float(np.round(rng.uniform(1400, 3900), 2)),
                "transaction_type": "ONLINE_PAYMENT",
                "payment_method": "Credit Card",
                "merchant": random.choice(merchants["ONLINE_PAYMENT"]),
                "location": customer_home[bc],
                "device_id": f"DEV-{abs(hash(bc)) % 900 + 100}",
                "dataset_label": 1,
            })
            idx_counter += 1

    df = pd.DataFrame(rows)
    return df


def save_sample_csv(df: pd.DataFrame):
    """Save generated dataset to dataset/sample_transactions.csv."""
    dataset_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dataset"))
    os.makedirs(dataset_dir, exist_ok=True)
    csv_path = os.path.join(dataset_dir, "sample_transactions.csv")
    df.to_csv(csv_path, index=False)
    print(f"[Seed] Saved sample dataset ({len(df)} rows) to {csv_path}")
    return csv_path


def seed_database(force: bool = False):
    """Initialize DB tables and seed with realistic analyzed transactions."""
    init_db()
    db = SessionLocal()
    try:
        existing_count = db.query(Transaction).count()
        if existing_count > 0 and not force:
            print(f"[Seed] Database already contains {existing_count} transactions. Skipping seed.")
            return existing_count

        if force:
            db.query(Transaction).delete()
            db.query(UploadBatch).delete()
            db.commit()

        raw_df = generate_realistic_transactions(600)
        save_sample_csv(raw_df)
        analyzed_df = analyze_transactions_df(raw_df)

        batch = UploadBatch(
            filename="sample_transactions.csv",
            total_rows=int(len(analyzed_df)),
            valid_rows=int(len(analyzed_df)),
            missing_values_found=0,
            duplicates_removed=0,
            suspicious_flagged=int(analyzed_df["is_suspicious"].sum()),
        )
        db.add(batch)
        db.flush()

        records = []
        for _, r in analyzed_df.iterrows():
            records.append(
                Transaction(
                    transaction_id=str(r["transaction_id"]),
                    customer_id=str(r["customer_id"]),
                    transaction_date=pd.to_datetime(r["transaction_date"], utc=True).to_pydatetime(),
                    amount=float(r["amount"]),
                    transaction_type=str(r["transaction_type"]),
                    payment_method=str(r["payment_method"]),
                    merchant=str(r["merchant"]),
                    location=str(r["location"]),
                    device_id=str(r["device_id"]),
                    is_suspicious=bool(r["is_suspicious"]),
                    risk_score=float(r["risk_score"]),
                    risk_level=str(r["risk_level"]),
                    anomaly_flags=str(r["anomaly_flags"]),
                    anomaly_explanation=str(r["anomaly_explanation"]),
                    dataset_label=int(r.get("dataset_label", 0)),
                    batch_id=batch.id,
                )
            )
        db.bulk_save_objects(records)
        db.commit()
        print(f"[Seed] Seeded {len(records)} transactions ({batch.suspicious_flagged} suspicious).")
        return len(records)
    finally:
        db.close()


if __name__ == "__main__":
    seed_database(force=True)
