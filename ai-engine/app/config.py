from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    vykronis_env: str = "demo"
    ai_engine_mode: str = "demo"  # "demo" | "claude"
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-4-20250514"
    anthropic_max_tokens: int = 2048
    ai_request_timeout_seconds: int = 60
    ai_max_retries: int = 2

    database_url: str = "postgresql://vykronis_app:change-me@localhost:5432/vykronis"
    redis_url: str = "redis://localhost:6379/0"
    kafka_bootstrap_servers: str = "localhost:9092"
    qdrant_url: str = "http://localhost:6333"
    qdrant_collection_runbooks: str = "vykronis_runbooks"

    backend_internal_url: str = "http://localhost:8081"
    internal_service_token: str = "demo-internal-service-token-change-in-prod"
    prometheus_url: str = "http://localhost:9090"
    loki_url: str = "http://localhost:3100"
    tempo_url: str = "http://localhost:3200"

    @property
    def is_live_claude(self) -> bool:
        return self.ai_engine_mode == "claude" and bool(self.anthropic_api_key.strip())


settings = Settings()
