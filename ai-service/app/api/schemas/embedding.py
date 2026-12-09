from pydantic import BaseModel, Field


class TextEmbeddingRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4000)


class ImageEmbeddingRequest(BaseModel):
    image_url: str = Field(..., min_length=5, max_length=1000)


class EmbeddingResponse(BaseModel):
    model: str
    dimension: int
    embedding: list[float]


class SimilarityRequest(BaseModel):
    vector_a: list[float]
    vector_b: list[float]


class SimilarityResponse(BaseModel):
    cosine_similarity: float
    normalized_score: float  # 0 to 100
