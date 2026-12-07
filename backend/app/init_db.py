from sqlalchemy import inspect

import app.models  # noqa: F401  Ensure all SQLAlchemy models are registered on Base.metadata
from app.database import Base, engine


def init_tables() -> list[str]:
    """Safely create any missing database tables without dropping or altering existing data."""
    Base.metadata.create_all(bind=engine)
    return sorted(inspect(engine).get_table_names())


if __name__ == "__main__":
    tables = init_tables()
    print("Verified tables:", tables)
