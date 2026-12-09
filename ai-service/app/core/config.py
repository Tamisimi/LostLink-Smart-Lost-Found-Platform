from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "LostLink AI Service"
    ai_provider_mode: str = "mock"  # mock | hf_api | local
    ai_service_api_key: str = "local-dev-ai-key"
    hf_api_token: str = ""
    text_model_name: str = "intfloat/multilingual-e5-small"
    text_embedding_dim: int = 384
    image_embedding_dim: int = 512

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
