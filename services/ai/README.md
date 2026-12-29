# Optional AI Service (`services/ai`)

Feature-based Python FastAPI microservice (disabled by default via `AI_ENABLED=false`).

## Architecture

```text
services/ai/
├── app/
│   ├── core/                 # Shared configuration, internal token auth, LLM providers
│   │   ├── config.py         # AISettings (AI_ENABLED, AI_PROVIDER, budgets)
│   │   ├── security.py       # require_enabled_and_auth (X-Internal-Token + feature flag)
│   │   └── providers.py      # LLMProvider interface + Mock, Ollama, Hosted providers
│   ├── features/             # Self-contained feature slices
│   │   ├── health/           # GET /health
│   │   ├── assist/           # POST /v1/assist (summarize, improve, action_items)
│   │   ├── rag/              # POST /v1/index-document & POST /v1/qa (ACL-filtered)
│   │   └── budget/           # GET/PATCH /v1/usage/{organization_id}
│   └── main.py               # FastAPI app wiring feature routers
└── tests/
    └── test_ai.py            # Unit tests for RAG ACLs, chunking, and token budgets
```

## Running Tests
```bash
python3 -m unittest discover -s tests -v
```
