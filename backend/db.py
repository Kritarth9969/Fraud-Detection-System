from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from config import Config

Base = declarative_base()


def get_engine():
    """Create SQLAlchemy engine for PostgreSQL (with optional SQLite fallback)."""
    db_url = Config.DATABASE_URL

    if Config.USE_SQLITE_FALLBACK:
        sqlite_url = f"sqlite:///{Config.SQLITE_PATH}"
        return create_engine(sqlite_url, connect_args={"check_same_thread": False})

    try:
        engine = create_engine(db_url, pool_pre_ping=True)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return engine
    except Exception as exc:
        print(f"[DB Warning] Could not connect to PostgreSQL ({db_url}): {exc}")
        raise


engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db():
    """Initialize all database tables defined in models."""
    import models  # noqa: F401
    Base.metadata.create_all(bind=engine)


def get_db():
    """Dependency helper to obtain and close a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
