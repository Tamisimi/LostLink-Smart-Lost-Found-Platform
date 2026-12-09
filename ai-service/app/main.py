from fastapi import FastAPI

from app.api.routes.embedding import router as embedding_router
from app.core.config import settings

app = FastAPI(title=settings.app_name, version="0.1.0")
app.include_router(embedding_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "UP", "mode": settings.ai_provider_mode}
