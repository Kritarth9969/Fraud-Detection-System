import io
import pandas as pd
import numpy as np


REQUIRED_COLUMNS = [
    "transaction_id",
    "customer_id",
    "transaction_date",
    "amount",
    "transaction_type",
    "payment_method",
    "merchant",
    "location",
]


def process_uploaded_csv(file_bytes: bytes, filename: str) -> dict:
    """
    Validate, profile, clean, and preprocess an uploaded CSV dataset.
    Detects missing values, duplicate records, and invalid data types.
    """
    try:
        raw_df = pd.read_csv(io.BytesIO(file_bytes))
    except Exception as exc:
        raise ValueError(f"Unable to parse CSV file '{filename}': {exc}")

    if raw_df.empty:
        raise ValueError("The uploaded CSV file contains no rows.")

    # Normalize column headers
    raw_df.columns = [str(c).strip().lower().replace(" ", "_") for c in raw_df.columns]

    missing_cols = [c for c in REQUIRED_COLUMNS if c not in raw_df.columns]
    if missing_cols:
        raise ValueError(
            f"Missing required CSV columns: {', '.join(missing_cols)}. "
            f"Expected at least: {', '.join(REQUIRED_COLUMNS)}"
        )

    total_rows = int(len(raw_df))

    # 1. Missing Value Detection (before cleaning)
    missing_by_col = {
        col: int(raw_df[col].isna().sum())
        for col in raw_df.columns
        if int(raw_df[col].isna().sum()) > 0
    }
    total_missing = int(sum(missing_by_col.values()))

    # 2. Duplicate Detection (by transaction_id or exact row)
    dup_by_id = int(raw_df.duplicated(subset=["transaction_id"]).sum())
    dup_exact = int(raw_df.duplicated().sum())
    duplicates_detected = max(dup_by_id, dup_exact)

    # Preview raw data (first 10 rows)
    preview_rows = raw_df.head(10).fillna("NULL").to_dict(orient="records")

    # 3. Data Cleaning & Preprocessing
    cleaned = raw_df.copy()

    # Drop rows missing critical identifiers or amount
    cleaned = cleaned.dropna(subset=["transaction_id", "customer_id", "amount", "transaction_date"])

    # Deduplicate keeping first occurrence
    cleaned = cleaned.drop_duplicates(subset=["transaction_id"], keep="first")

    # Fill non-critical categorical missing values
    for col in ["transaction_type", "payment_method", "merchant", "location", "device_id"]:
        if col in cleaned.columns:
            cleaned[col] = cleaned[col].fillna("Unknown").astype(str).str.strip()
        else:
            cleaned[col] = "Unknown"

    # Parse & validate numeric amount
    cleaned["amount"] = pd.to_numeric(cleaned["amount"], errors="coerce")
    invalid_amount_rows = int(cleaned["amount"].isna().sum() + (cleaned["amount"] < 0).sum())
    cleaned = cleaned[cleaned["amount"].notna() & (cleaned["amount"] >= 0)]

    # Parse & validate dates
    cleaned["transaction_date"] = pd.to_datetime(cleaned["transaction_date"], utc=True, errors="coerce")
    invalid_date_rows = int(cleaned["transaction_date"].isna().sum())
    cleaned = cleaned[cleaned["transaction_date"].notna()]

    # Normalize string casing for transaction_type
    cleaned["transaction_type"] = cleaned["transaction_type"].str.upper().str.replace(" ", "_")
    cleaned["transaction_id"] = cleaned["transaction_id"].astype(str).str.strip()
    cleaned["customer_id"] = cleaned["customer_id"].astype(str).str.strip()

    if "dataset_label" in cleaned.columns:
        cleaned["dataset_label"] = pd.to_numeric(cleaned["dataset_label"], errors="coerce").fillna(0).astype(int)
    else:
        cleaned["dataset_label"] = 0

    if cleaned.empty:
        raise ValueError("No valid transaction rows remained after data cleaning and type validation.")

    return {
        "cleaned_df": cleaned.reset_index(drop=True),
        "quality_report": {
            "filename": filename,
            "total_rows": total_rows,
            "valid_rows": int(len(cleaned)),
            "missing_values_found": total_missing,
            "missing_by_column": missing_by_col,
            "duplicates_removed": duplicates_detected,
            "invalid_rows_removed": invalid_amount_rows + invalid_date_rows,
            "columns": list(raw_df.columns),
            "preview": preview_rows,
        },
    }
