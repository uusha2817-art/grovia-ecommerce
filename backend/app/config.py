import os
from pathlib import Path
from urllib.parse import quote_plus
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    APP_NAME: str = "Grovia API"
    DB_HOST: str = os.getenv("DB_HOST", "127.0.0.1")
    DB_PORT: int = int(os.getenv("DB_PORT", "3306"))
    DB_USER: str = os.getenv("DB_USER", "root")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "")
    DB_NAME: str = os.getenv("DB_NAME", "grovia_db")
    DB_SSL_CA: str = os.getenv("DB_SSL_CA", "").strip()

    JWT_SECRET: str = os.getenv("JWT_SECRET", "grovia-dev-secret-change-in-production")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRE_MINUTES: int = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))

    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174",
        ).split(",")
        if origin.strip()
    ]

    UPLOAD_DIR: Path = BASE_DIR / os.getenv("UPLOAD_DIR", "app/uploads")
    MAX_UPLOAD_SIZE_BYTES: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "5")) * 1024 * 1024

    SEED_ADMIN_EMAIL: str = os.getenv("SEED_ADMIN_EMAIL", "admin@grovia.app")
    SEED_ADMIN_PASSWORD: str = os.getenv("SEED_ADMIN_PASSWORD", "Admin@123")

    @property
    def database_url(self) -> str:
        override = os.getenv("DATABASE_URL", "").strip()
        if override:
            if override.startswith("mysql://"):
                return "mysql+pymysql://" + override[len("mysql://") :]
            return override
        user = quote_plus(self.DB_USER)
        password = quote_plus(self.DB_PASSWORD)
        return (
            f"mysql+pymysql://{user}:{password}@{self.DB_HOST}:{self.DB_PORT}"
            f"/{self.DB_NAME}?charset=utf8mb4"
        )

    def mysql_ssl_args(self) -> dict | None:
        if not self.DB_SSL_CA:
            return None
        ca_path = Path(self.DB_SSL_CA)
        if not ca_path.is_absolute():
            ca_path = BASE_DIR / ca_path
        return {"ca": str(ca_path)}


settings = Settings()
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
