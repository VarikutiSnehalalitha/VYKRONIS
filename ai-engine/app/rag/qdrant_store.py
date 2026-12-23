from app.config import settings
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams


def ensure_runbooks_collection(client: QdrantClient | None = None, vector_size: int = 384) -> None:
    qc = client or QdrantClient(url=settings.qdrant_url)
    existing = {c.name for c in qc.get_collections().collections}
    if settings.qdrant_collection_runbooks not in existing:
        qc.create_collection(
            collection_name=settings.qdrant_collection_runbooks,
            vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
        )
