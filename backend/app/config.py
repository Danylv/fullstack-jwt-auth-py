from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = ""
    jwt_access_secret: str = ""
    jwt_refresh_secret: str = ""
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 30

    client_url: str = "http://localhost:5173"
    api_url: str = "http://localhost:8000"
    cookie_secure: bool = False

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""


settings = Settings()
