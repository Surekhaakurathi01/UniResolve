from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache

class Settings(BaseSettings):
    app_name: str = "UniResolve API"
    environment: str = "development"
    database_url: str = "sqlite:///./uniresolve_dev.db"
    secret_key: str = "CHANGE_ME_TO_A_LONG_RANDOM_SECRET"
    access_token_expire_minutes: int = 60
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    ai_agent_url: str | None = None
    ai_agent_api_key: str | None = None
    ai_mode: str = "auto"  # rules | gemini | auto (sent to the AI service)
    ai_timeout_seconds: float = 25.0
    upload_dir: str = "./uploads"
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

@lru_cache
def get_settings():
    return Settings()

settings = get_settings()
