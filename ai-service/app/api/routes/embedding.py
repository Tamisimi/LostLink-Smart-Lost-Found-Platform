import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.api.schemas.embedding import (
    EmbeddingResponse,
    ImageEmbeddingRequest,
    SimilarityRequest,
    SimilarityResponse,
    TextEmbeddingRequest,
)
from app.core.config import settings
from app.services.embedding_service import cosine_similarity, deterministic_mock_vector

router = APIRouter(prefix="/api/v1/embeddings", tags=["Embeddings"])


def verify_api_key(x_api_key: str = Header(default="")) -> None:
    if settings.ai_service_api_key and x_api_key != settings.ai_service_api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid AI service API key",
        )


@router.post("/text", response_model=EmbeddingResponse, dependencies=[Depends(verify_api_key)])
async def embed_text(payload: TextEmbeddingRequest) -> EmbeddingResponse:
    mode = settings.ai_provider_mode.lower()
    if mode == "hf_api" and settings.hf_api_token:
        url = f"https://router.huggingface.co/hf-inference/models/{settings.text_model_name}/pipeline/feature-extraction"
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                url,
                headers={"Authorization": f"Bearer {settings.hf_api_token}"},
                json={"inputs": f"passage: {payload.text}"},
            )
            if resp.status_code == 200:
                data = resp.json()
                vec = data[0] if isinstance(data[0], list) else data
                return EmbeddingResponse(
                    model=settings.text_model_name,
                    dimension=len(vec),
                    embedding=vec,
                )

    vector = deterministic_mock_vector(payload.text, settings.text_embedding_dim)
    return EmbeddingResponse(
        model=f"{settings.text_model_name} ({mode})",
        dimension=len(vector),
        embedding=vector,
    )


@router.post("/image", response_model=EmbeddingResponse, dependencies=[Depends(verify_api_key)])
async def embed_image(payload: ImageEmbeddingRequest) -> EmbeddingResponse:
    vector = deterministic_mock_vector(payload.image_url, settings.image_embedding_dim)
    return EmbeddingResponse(
        model=f"openclip-vit-b-32 ({settings.ai_provider_mode})",
        dimension=len(vector),
        embedding=vector,
    )


@router.post("/similarity", response_model=SimilarityResponse, dependencies=[Depends(verify_api_key)])
def calculate_similarity(payload: SimilarityRequest) -> SimilarityResponse:
    try:
        cos, score = cosine_similarity(payload.vector_a, payload.vector_b)
        return SimilarityResponse(cosine_similarity=cos, normalized_score=score)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
