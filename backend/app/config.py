from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "SuperMart Pro"
    secret_key: str = "supermart-dev-secret-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480
    database_url: str = "sqlite:///./supermarket.db"
    tax_rate: float = 0.08


settings = Settings()
