import io
import pandas as pd
from flask import Flask, jsonify, request, Response
from flask_cors import CORS
from sqlalchemy import desc, asc

from config import Config
from db import SessionLocal, init_db
from models import Transaction, UploadBatch
from analytics_engine import (
    analyze_transactions_df,
    compute_dashboard_analytics,
    generate_insights_and_recommendations,
)
from data_processor import process_uploaded_csv
from seed_data import seed_database

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = Config.MAX_CONTENT_LENGTH
CORS(app)


def _load_transactions_df(db, filters: dict = None) -> pd.DataFrame:
    """Load transactions from PostgreSQL into a Pandas DataFrame with optional filters."""
    query = db.query(Transaction)

    if filters:
        if filters.get("transaction_type") and filters["transaction_type"] != "ALL":
            query = query.filter(Transaction.transaction_type == filters["transaction_type"])
        if filters.get("location") and filters["location"] != "ALL":
            query = query.filter(Transaction.location == filters["location"])
        if filters.get("status") == "Suspicious":
            query = query.filter(Transaction.is_suspicious.is_(True))
        elif filters.get("status") == "Legitimate":
            query = query.filter(Transaction.is_suspicious.is_(False))

    rows = query.all()
    if not rows:
        return pd.DataFrame()

    data = [
        {
            "id": r.id,
            "transaction_id": r.transaction_id,
            "customer_id": r.customer_id,
            "transaction_date": r.transaction_date,
            "amount": r.amount,
            "transaction_type": r.transaction_type,
            "payment_method": r.payment_method,
            "merchant": r.merchant,
            "location": r.location,
            "device_id": r.device_id,
            "is_suspicious": r.is_suspicious,
            "risk_score": r.risk_score,
            "risk_level": r.risk_level,
            "anomaly_flags": r.anomaly_flags,
            "anomaly_explanation": r.anomaly_explanation,
            "dataset_label": r.dataset_label,
        }
        for r in rows
    ]
    df = pd.DataFrame(data)

    if filters and filters.get("month") and filters["month"] != "ALL":
        df["transaction_date"] = pd.to_datetime(df["transaction_date"], utc=True)
        df = df[df["transaction_date"].dt.strftime("%Y-%m") == filters["month"]]

    return df


@app.route("/api/health", methods=["GET"])
def health_check():
    """Verify API and database connectivity."""
    db = SessionLocal()
    try:
        tx_count = db.query(Transaction).count()
        return jsonify({
            "status": "ok",
            "service": "Fraud Detection & Financial Risk Analytics API",
            "transactions_in_db": tx_count,
        })
    except Exception as exc:
        return jsonify({"status": "error", "message": str(exc)}), 500
    finally:
        db.close()


@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    """Return all dashboard KPIs and chart data from PostgreSQL."""
    db = SessionLocal()
    try:
        filters = {
            "transaction_type": request.args.get("transaction_type", "ALL"),
            "location": request.args.get("location", "ALL"),
            "month": request.args.get("month", "ALL"),
            "status": request.args.get("status", "ALL"),
        }
        # Always fetch unfiltered filter options so dropdowns stay populated
        all_df = _load_transactions_df(db)
        filtered_df = _load_transactions_df(db, filters)

        analytics = compute_dashboard_analytics(filtered_df)
        if not all_df.empty:
            all_df["transaction_date"] = pd.to_datetime(all_df["transaction_date"], utc=True)
            analytics["filter_options"] = {
                "types": sorted(all_df["transaction_type"].unique().tolist()),
                "locations": sorted(all_df["location"].unique().tolist()),
                "months": sorted(all_df["transaction_date"].dt.strftime("%Y-%m").unique().tolist()),
            }

        # Include recent suspicious transactions for quick dashboard table
        recent_susp = (
            db.query(Transaction)
            .filter(Transaction.is_suspicious.is_(True))
            .order_by(desc(Transaction.transaction_date))
            .limit(6)
            .all()
        )
        analytics["recent_suspicious"] = [t.to_dict() for t in recent_susp]
        return jsonify(analytics)
    except Exception as exc:
        return jsonify({"error": f"Failed to compute dashboard analytics: {exc}"}), 500
    finally:
        db.close()


@app.route("/api/transactions", methods=["GET"])
def get_transactions():
    """Paginated, searchable, filterable, and sortable transactions endpoint."""
    db = SessionLocal()
    try:
        search = request.args.get("search", "").strip()
        tx_type = request.args.get("transaction_type", "ALL")
        status = request.args.get("status", "ALL")
        location = request.args.get("location", "ALL")
        min_amount = request.args.get("min_amount", type=float)
        max_amount = request.args.get("max_amount", type=float)
        sort_by = request.args.get("sort_by", "transaction_date")
        sort_order = request.args.get("sort_order", "desc")
        page = max(request.args.get("page", 1, type=int), 1)
        limit = min(max(request.args.get("limit", 15, type=int), 1), 100)

        query = db.query(Transaction)

        if search:
            like_pattern = f"%{search}%"
            query = query.filter(
                (Transaction.transaction_id.ilike(like_pattern))
                | (Transaction.customer_id.ilike(like_pattern))
                | (Transaction.merchant.ilike(like_pattern))
            )
        if tx_type and tx_type != "ALL":
            query = query.filter(Transaction.transaction_type == tx_type)
        if location and location != "ALL":
            query = query.filter(Transaction.location == location)
        if status == "Suspicious":
            query = query.filter(Transaction.is_suspicious.is_(True))
        elif status == "Legitimate":
            query = query.filter(Transaction.is_suspicious.is_(False))
        if min_amount is not None:
            query = query.filter(Transaction.amount >= min_amount)
        if max_amount is not None:
            query = query.filter(Transaction.amount <= max_amount)

        sort_col_map = {
            "amount": Transaction.amount,
            "transaction_date": Transaction.transaction_date,
            "risk_score": Transaction.risk_score,
        }
        sort_col = sort_col_map.get(sort_by, Transaction.transaction_date)
        query = query.order_by(desc(sort_col) if sort_order == "desc" else asc(sort_col))

        total = query.count()
        items = query.offset((page - 1) * limit).limit(limit).all()

        return jsonify({
            "transactions": [t.to_dict() for t in items],
            "pagination": {
                "total": total,
                "page": page,
                "limit": limit,
                "total_pages": max((total + limit - 1) // limit, 1),
            },
        })
    except Exception as exc:
        return jsonify({"error": f"Failed to fetch transactions: {exc}"}), 500
    finally:
        db.close()


@app.route("/api/transactions/<string:tx_id>", methods=["GET"])
def get_transaction_detail(tx_id):
    """Fetch complete details for a single transaction by transaction_id."""
    db = SessionLocal()
    try:
        tx = db.query(Transaction).filter(Transaction.transaction_id == tx_id).first()
        if not tx:
            return jsonify({"error": f"Transaction {tx_id} not found"}), 404
        return jsonify(tx.to_dict())
    finally:
        db.close()


@app.route("/api/anomalies", methods=["GET"])
def get_anomalies():
    """Return statistical anomaly thresholds, breakdown, and flagged transactions."""
    db = SessionLocal()
    try:
        df = _load_transactions_df(db)
        if df.empty:
            return jsonify({"summary": {}, "flagged_transactions": [], "risk_levels": []})

        df["amount"] = pd.to_numeric(df["amount"], errors="coerce").fillna(0.0)
        q1 = float(df["amount"].quantile(0.25))
        q3 = float(df["amount"].quantile(0.75))
        iqr = q3 - q1
        iqr_upper = round(q3 + 1.5 * iqr, 2)
        mean_amt = round(float(df["amount"].mean()), 2)
        std_amt = round(float(df["amount"].std(ddof=0)), 2)

        susp_df = df[df["is_suspicious"] == True]
        risk_counts = (
            df.groupby("risk_level")["transaction_id"]
            .count()
            .to_dict()
        )
        risk_levels = [
            {"level": lvl, "count": int(risk_counts.get(lvl, 0))}
            for lvl in ["Low", "Medium", "High", "Critical"]
        ]

        risk_filter = request.args.get("risk_level", "ALL")
        flagged_query = db.query(Transaction).filter(Transaction.is_suspicious.is_(True))
        if risk_filter and risk_filter != "ALL":
            flagged_query = flagged_query.filter(Transaction.risk_level == risk_filter)

        flagged = flagged_query.order_by(desc(Transaction.risk_score)).limit(100).all()

        return jsonify({
            "summary": {
                "total_analyzed": int(len(df)),
                "total_flagged": int(len(susp_df)),
                "mean_amount": mean_amt,
                "std_amount": std_amt,
                "iqr_upper_threshold": iqr_upper,
                "z_score_cutoff": 2.5,
            },
            "risk_levels": risk_levels,
            "flagged_transactions": [t.to_dict() for t in flagged],
        })
    except Exception as exc:
        return jsonify({"error": f"Anomaly analysis error: {exc}"}), 500
    finally:
        db.close()


@app.route("/api/upload", methods=["POST"])
def upload_csv():
    """Validate, clean, analyze, and persist an uploaded transaction CSV."""
    if "file" not in request.files:
        return jsonify({"error": "No CSV file provided in 'file' form field."}), 400

    file = request.files["file"]
    if not file.filename or not file.filename.lower().endswith(".csv"):
        return jsonify({"error": "Invalid file format. Please upload a .csv file."}), 400

    mode = request.form.get("mode", "append")  # 'append' or 'replace'

    db = SessionLocal()
    try:
        file_bytes = file.read()
        processed = process_uploaded_csv(file_bytes, file.filename)
        cleaned_df = processed["cleaned_df"]
        quality_report = processed["quality_report"]

        # Run statistical & behavioral anomaly detection on uploaded dataset
        analyzed_df = analyze_transactions_df(cleaned_df)
        suspicious_count = int(analyzed_df["is_suspicious"].sum())

        if mode == "replace":
            db.query(Transaction).delete()
            db.commit()

        batch = UploadBatch(
            filename=file.filename,
            total_rows=quality_report["total_rows"],
            valid_rows=quality_report["valid_rows"],
            missing_values_found=quality_report["missing_values_found"],
            duplicates_removed=quality_report["duplicates_removed"],
            suspicious_flagged=suspicious_count,
        )
        db.add(batch)
        db.flush()

        existing_ids = {
            r[0] for r in db.query(Transaction.transaction_id).all()
        }

        inserted = 0
        skipped_existing = 0
        new_records = []
        for _, r in analyzed_df.iterrows():
            tx_id = str(r["transaction_id"])
            if tx_id in existing_ids:
                skipped_existing += 1
                continue
            existing_ids.add(tx_id)
            new_records.append(
                Transaction(
                    transaction_id=tx_id,
                    customer_id=str(r["customer_id"]),
                    transaction_date=pd.to_datetime(r["transaction_date"], utc=True).to_pydatetime(),
                    amount=float(r["amount"]),
                    transaction_type=str(r["transaction_type"]),
                    payment_method=str(r["payment_method"]),
                    merchant=str(r["merchant"]),
                    location=str(r["location"]),
                    device_id=str(r.get("device_id", "Unknown")),
                    is_suspicious=bool(r["is_suspicious"]),
                    risk_score=float(r["risk_score"]),
                    risk_level=str(r["risk_level"]),
                    anomaly_flags=str(r["anomaly_flags"]),
                    anomaly_explanation=str(r["anomaly_explanation"]),
                    dataset_label=int(r.get("dataset_label", 0)),
                    batch_id=batch.id,
                )
            )
            inserted += 1

        if new_records:
            db.bulk_save_objects(new_records)
        db.commit()

        quality_report["suspicious_flagged"] = suspicious_count
        quality_report["inserted_rows"] = inserted
        quality_report["skipped_existing_duplicates"] = skipped_existing

        return jsonify({
            "message": f"Processed '{file.filename}' successfully ({inserted} new records imported).",
            "quality_report": quality_report,
            "batch": batch.to_dict(),
        }), 201
    except ValueError as val_err:
        db.rollback()
        return jsonify({"error": str(val_err)}), 400
    except Exception as exc:
        db.rollback()
        return jsonify({"error": f"CSV import failed: {exc}"}), 500
    finally:
        db.close()


@app.route("/api/upload/batches", methods=["GET"])
def get_upload_batches():
    """List CSV upload history."""
    db = SessionLocal()
    try:
        batches = db.query(UploadBatch).order_by(desc(UploadBatch.uploaded_at)).limit(20).all()
        return jsonify({"batches": [b.to_dict() for b in batches]})
    finally:
        db.close()


@app.route("/api/upload/template", methods=["GET"])
def download_template():
    """Download a clean sample CSV template."""
    sample_csv = (
        "transaction_id,customer_id,transaction_date,amount,transaction_type,payment_method,merchant,location,device_id\n"
        "TXN-900001,CUST-1001,2026-11-15T14:22:00Z,145.50,POS_PURCHASE,Credit Card,Amazon Retail,New York USA,DEV-101\n"
        "TXN-900002,CUST-1002,2026-11-15T02:15:00Z,9850.00,WIRE_TRANSFER,Wire,Swift Intl Wire,London UK,DEV-204\n"
        "TXN-900003,CUST-1001,2026-11-15T14:25:00Z,320.00,ONLINE_PAYMENT,Credit Card,Apple Store,New York USA,DEV-101\n"
    )
    return Response(
        sample_csv,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=transactions_template.csv"},
    )


@app.route("/api/insights", methods=["GET"])
def get_insights():
    """Return auto-generated analytical findings and business recommendations."""
    db = SessionLocal()
    try:
        df = _load_transactions_df(db)
        insights = generate_insights_and_recommendations(df)
        return jsonify(insights)
    except Exception as exc:
        return jsonify({"error": f"Insights generation failed: {exc}"}), 500
    finally:
        db.close()


@app.route("/api/export", methods=["GET"])
def export_csv():
    """Export filtered transactions to CSV."""
    db = SessionLocal()
    try:
        status = request.args.get("status", "ALL")
        tx_type = request.args.get("transaction_type", "ALL")
        df = _load_transactions_df(db, {"status": status, "transaction_type": tx_type})
        if df.empty:
            return jsonify({"error": "No transactions match the export criteria."}), 404

        export_cols = [
            "transaction_id",
            "customer_id",
            "transaction_date",
            "amount",
            "transaction_type",
            "payment_method",
            "merchant",
            "location",
            "is_suspicious",
            "risk_score",
            "risk_level",
            "anomaly_explanation",
        ]
        csv_buffer = io.StringIO()
        df[export_cols].to_csv(csv_buffer, index=False)
        return Response(
            csv_buffer.getvalue(),
            mimetype="text/csv",
            headers={"Content-Disposition": "attachment; filename=fraud_analytics_report.csv"},
        )
    finally:
        db.close()


@app.route("/api/seed", methods=["POST"])
def trigger_seed():
    """Seed sample dataset into database."""
    try:
        force = request.json.get("force", False) if request.is_json else False
        count = seed_database(force=force)
        return jsonify({"message": f"Database ready with {count} transactions."})
    except Exception as exc:
        return jsonify({"error": f"Seeding failed: {exc}"}), 500


if __name__ == "__main__":
    init_db()
    seed_database(force=False)
    app.run(host="0.0.0.0", port=Config.PORT, debug=(Config.FLASK_ENV == "development"))
