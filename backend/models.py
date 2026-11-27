import json
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
)
from sqlalchemy.orm import relationship
from db import Base


class UploadBatch(Base):
    """Tracks CSV dataset uploads and preprocessing quality metrics."""
    __tablename__ = "upload_batches"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    total_rows = Column(Integer, nullable=False, default=0)
    valid_rows = Column(Integer, nullable=False, default=0)
    missing_values_found = Column(Integer, nullable=False, default=0)
    duplicates_removed = Column(Integer, nullable=False, default=0)
    suspicious_flagged = Column(Integer, nullable=False, default=0)
    uploaded_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    transactions = relationship("Transaction", back_populates="batch")

    def to_dict(self):
        return {
            "id": self.id,
            "filename": self.filename,
            "total_rows": self.total_rows,
            "valid_rows": self.valid_rows,
            "missing_values_found": self.missing_values_found,
            "duplicates_removed": self.duplicates_removed,
            "suspicious_flagged": self.suspicious_flagged,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None,
        }


class Transaction(Base):
    """Financial transaction record with statistical anomaly indicators."""
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(64), unique=True, nullable=False, index=True)
    customer_id = Column(String(64), nullable=False, index=True)
    transaction_date = Column(DateTime(timezone=True), nullable=False, index=True)
    amount = Column(Float, nullable=False, index=True)
    transaction_type = Column(String(50), nullable=False, index=True)
    payment_method = Column(String(50), nullable=False)
    merchant = Column(String(120), nullable=False)
    location = Column(String(100), nullable=False, index=True)
    device_id = Column(String(64), nullable=True)

    # Anomaly & Risk Analysis fields
    is_suspicious = Column(Boolean, nullable=False, default=False, index=True)
    risk_score = Column(Float, nullable=False, default=0.0)
    risk_level = Column(String(20), nullable=False, default="Low")
    anomaly_flags = Column(Text, nullable=True)  # JSON list of flag keys
    anomaly_explanation = Column(Text, nullable=True)
    dataset_label = Column(Integer, default=0)

    batch_id = Column(Integer, ForeignKey("upload_batches.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    batch = relationship("UploadBatch", back_populates="transactions")

    def to_dict(self):
        flags = []
        if self.anomaly_flags:
            try:
                flags = json.loads(self.anomaly_flags)
            except Exception:
                flags = []
        return {
            "id": self.id,
            "transaction_id": self.transaction_id,
            "customer_id": self.customer_id,
            "transaction_date": self.transaction_date.isoformat() if self.transaction_date else None,
            "amount": round(float(self.amount), 2),
            "transaction_type": self.transaction_type,
            "payment_method": self.payment_method,
            "merchant": self.merchant,
            "location": self.location,
            "device_id": self.device_id,
            "is_suspicious": bool(self.is_suspicious),
            "status": "Suspicious" if self.is_suspicious else "Legitimate",
            "risk_score": round(float(self.risk_score), 2),
            "risk_level": self.risk_level,
            "anomaly_flags": flags,
            "anomaly_explanation": self.anomaly_explanation or "No unusual patterns detected.",
            "dataset_label": self.dataset_label,
            "batch_id": self.batch_id,
        }
