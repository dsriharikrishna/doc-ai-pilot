import asyncio
import unittest

from app.core.providers import MockLLMProvider
from app.features.budget.manager import TokenBudgetManager
from app.features.rag.store import PermissionAwareVectorStore, chunk_text


class AIServiceUnitTests(unittest.TestCase):
    def test_permission_aware_vector_store_filters_unauthorized_docs(self):
        async def run():
            provider = MockLLMProvider()
            store = PermissionAwareVectorStore()

            emb1 = await provider.embed("Engineering architecture guide")
            emb2 = await provider.embed("Executive confidential salary plan")

            store.upsert_document(
                "org-1",
                "doc-public",
                "Eng Guide",
                [("Engineering architecture guide", emb1)],
            )
            store.upsert_document(
                "org-1",
                "doc-secret",
                "HR Secret",
                [("Executive confidential salary plan", emb2)],
            )

            q_emb = await provider.embed("confidential salary")
            hits = store.search("org-1", {"doc-public"}, q_emb, top_k=4)
            self.assertEqual([h.document_id for h in hits], ["doc-public"])

        asyncio.run(run())

    def test_budget_manager_blocks_when_cap_exceeded(self):
        mgr = TokenBudgetManager(default_limit=50)
        mgr.record("org-1", 50)
        with self.assertRaises(PermissionError):
            mgr.check_budget("org-1")

    def test_chunk_text_splits_with_overlap(self):
        text = "word " * 150
        chunks = chunk_text(text, chunk_size=200, overlap=20)
        self.assertGreater(len(chunks), 1)


if __name__ == "__main__":
    unittest.main()
