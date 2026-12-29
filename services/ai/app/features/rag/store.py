from dataclasses import dataclass
import math


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    cleaned = " ".join(text.split())
    if not cleaned:
        return []
    chunks: list[str] = []
    start = 0
    while start < len(cleaned):
        end = min(len(cleaned), start + chunk_size)
        chunks.append(cleaned[start:end])
        if end == len(cleaned):
            break
        start = max(0, end - overlap)
    return chunks


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a)) or 1.0
    nb = math.sqrt(sum(y * y for y in b)) or 1.0
    return dot / (na * nb)


@dataclass
class VectorChunk:
    organization_id: str
    document_id: str
    title: str
    content: str
    embedding: list[float]


class PermissionAwareVectorStore:
    """Vector store enforcing tenant isolation + allowed_document_ids ACLs."""

    def __init__(self) -> None:
        self._chunks: list[VectorChunk] = []

    def upsert_document(
        self,
        organization_id: str,
        document_id: str,
        title: str,
        chunks: list[tuple[str, list[float]]],
    ) -> int:
        self._chunks = [
            c
            for c in self._chunks
            if not (
                c.organization_id == organization_id and c.document_id == document_id
            )
        ]
        for text, emb in chunks:
            self._chunks.append(
                VectorChunk(
                    organization_id=organization_id,
                    document_id=document_id,
                    title=title,
                    content=text,
                    embedding=emb,
                )
            )
        return len(chunks)

    def search(
        self,
        organization_id: str,
        allowed_document_ids: set[str],
        query_embedding: list[float],
        top_k: int = 4,
    ) -> list[VectorChunk]:
        candidates = [
            c
            for c in self._chunks
            if c.organization_id == organization_id
            and c.document_id in allowed_document_ids
        ]
        scored = sorted(
            candidates,
            key=lambda c: cosine_similarity(query_embedding, c.embedding),
            reverse=True,
        )
        return scored[:top_k]
