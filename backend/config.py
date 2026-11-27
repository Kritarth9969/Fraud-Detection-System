import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Application configuration loaded from environment variables."""
    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    PORT = int(os.getenv("FLASK_PORT", 5000))
    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/fraud_analytics"
    )
    USE_SQLITE_FALLBACK = os.getenv("USE_SQLITE_FALLBACK", "false").lower() == "true"
    SQLITE_PATH = os.path.join(os.path.dirname(__file__), "fraud_analytics_local.db")
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MB max CSV upload
