# Phase 3: Supabase Vector Storage and Similarity Retrieval

## Status

Phase 3 connects the existing PDF-to-embedding pipeline to Supabase. It stores each chunk's content, source metadata, and embedding in the `document_chunks` table, then embeds a user question with the same Ollama embedding service and requests similar chunks through the `match_document_chunks` Supabase RPC function.

This phase provides persistent chunk storage and similarity retrieval. [Phase 4](PHASE-4-RAG-LLM-INTEGRATION.md) builds on it to filter retrieved results and generate grounded answers with a local Ollama LLM. [Phase 5](PHASE-5-HTTP-API.md) exposes upload and chat through an HTTP API; no UI is included.

## Pipeline

```text
PDF -> extraction -> preprocessing -> chunking -> Ollama embeddings
    -> Supabase document_chunks

Question -> Ollama query embedding -> match_document_chunks RPC
         -> matching chunks -> relevance threshold -> LLM answer
```

The ingestion and embedding stages are described in [Phase 1](PHASE-1-INGESTION-AND-CHUNKING.md) and [Phase 2](PHASE-2-EMBEDDINGS.md).

## Implemented components

### Supabase client configuration

`server/src/lib/supabase.client.ts` creates the Supabase client using `SUPABASE_URL` and `SUPABASE_SECRET_KEY` from the environment. It loads `.env` through `dotenv/config` and fails during initialization if either value is missing. The client uses the `ws` transport for Supabase Realtime.

### Chunk persistence

`server/src/services/vector-store.service.ts` exports `storeDocumentChunks(chunks)`. It maps chunks to `content`, `file_name`, `chunk_index`, `total_pages`, and `embedding` columns in `document_chunks`, inserts the records, and returns selected record IDs and source indexes. Empty input returns an empty array. Supabase insert errors are surfaced as exceptions.

### Similarity retrieval

`server/src/services/retrieval.service.ts` exports `searchSimilarChunks(question, matchCount = 5, fileName?)`. It generates an embedding for the question with the existing Ollama embedding service, then calls `match_document_chunks` or, when a filename is supplied, `match_document_chunks_filtered`. The filtered RPC receives `query_embedding`, `match_count`, and `p_file_name`. The function returns the RPC results and throws if Supabase reports an error.

The database must provide a `document_chunks` table with a vector column compatible with the embedding model and the RPCs `match_document_chunks` and `match_document_chunks_filtered`, returning matching content, source fields, and distance. The SQL schema/migration is not included in the repository, so the exact vector dimension, distance operator, index type, and RPC definitions are defined by the Supabase project setup.

### End-to-end demonstrations

- `server/src/test-store-pipeline.ts` reads a PDF path, runs `processPDF` (extraction, chunking, and embedding), and stores the resulting chunks.
- `server/src/test-search.ts` runs a sample natural-language question and displays up to five similar chunks.
- `server/src/test-supabase.ts` checks connectivity by selecting at most one row from `document_chunks`.

These are runnable demonstration scripts, not automated integration assertions.

## Configuration and prerequisites

Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in the server environment. Ollama must be running with the embedding model configured by Phase 2. The Supabase project must have the `document_chunks` table and `match_document_chunks` RPC configured to match the code's column and parameter names. Keep the secret key out of source control and logs.

## Verification

Run from the `server` directory after configuring the environment and database:

```text
npx tsx src/test-supabase.ts
npx tsx src/test-store-pipeline.ts ./terms-and-condition.pdf
npx tsx src/test-search.ts
```

The first script checks connectivity, the second exercises PDF ingestion through database insertion, and the third exercises query embedding and similarity lookup. They require live Supabase and Ollama services; they are not isolated automated tests.

## Current RAG scope

| Capability | State |
| --- | --- |
| PDF extraction, cleanup, and chunking | Implemented in Phase 1 |
| Ollama chunk and query embeddings | Implemented in Phase 2 |
| Persistent chunk and embedding storage in Supabase | Implemented in Phase 3 |
| Similarity search through Supabase RPC | Implemented in Phase 3 |
| LLM answer generation grounded in retrieved chunks | Implemented in Phase 4 |
| HTTP API | Implemented in Phase 5 |
| User interface | Not implemented |
| Database schema/migration checked into this repository | Not present |

## Limitations and follow-up

- Storage inserts new chunk records; no document-level ID, replacement, update, or delete flow is implemented. Re-uploading a file can create duplicates unless the database or caller handles that case.
- Retrieval delegates ranking and distance semantics to the database function. Its SQL definition and vector index are not versioned here.
- The client uses a secret key. Server-side access must be restricted, and the key must remain private.
- The RAG service applies a fixed distance threshold of 0.50; per-file filtering is available through the optional `fileName` query field. Pagination is not implemented.
- The chat model and endpoint are hard-coded in the LLM service.

## Relevant files

- `server/src/lib/supabase.client.ts` - Supabase client and environment configuration.
- `server/src/services/vector-store.service.ts` - chunk persistence.
- `server/src/services/retrieval.service.ts` - query embedding and similarity RPC.
- `server/src/services/embedding.service.ts` - shared Ollama embedding client.
- `server/src/test-store-pipeline.ts` - ingestion-to-storage demonstration.
- `server/src/test-search.ts` - similarity retrieval demonstration.
- `server/src/services/rag.service.ts` and `server/src/services/llm.service.ts` - retrieval-to-answer flow, documented in [Phase 4](PHASE-4-RAG-LLM-INTEGRATION.md).
- `server/src/test-supabase.ts` - connection check.
