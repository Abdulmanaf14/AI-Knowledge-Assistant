# Phase 2: Embeddings and Vector Generation

## Status

Phase 2 adds local embedding generation to the PDF ingestion and chunking pipeline. Ollama serves the `nomic-embed-text` model, and the pipeline stores each generated embedding alongside its text and source metadata in the returned in-memory chunk object.

Phase 3 adds persistent storage and similarity retrieval using Supabase; see [Phase 3: Supabase Vector Storage and Similarity Retrieval](PHASE-3-SUPABASE-STORAGE-AND-RETRIEVAL.md). Grounded answer generation is not implemented, so the project is not yet an end-to-end RAG application.

## Pipeline

```text
PDF -> text extraction -> preprocessing -> chunking
    -> Ollama embedding generation -> chunks with text, metadata, and embedding vectors
```

The orchestration function is `processPDF` in `server/src/services/document.service.ts`. It loads and cleans the PDF, creates recursive chunks (1000-character target with 150-character overlap), generates one embedding per chunk, then returns the chunks with their embeddings.

## Implemented components

### Local embedding provider

`server/src/services/embedding.service.ts` exports `generateEmbeddings(texts)`. It sends the input texts in one request to Ollama's local `http://localhost:11434/api/embed` endpoint using the `nomic-embed-text` model. Empty input returns an empty array. HTTP failures are surfaced as errors, and the service checks that Ollama returned one embedding for every input text.

The Ollama service and the `nomic-embed-text` model must be available locally. The endpoint and model are currently constants in the service.

### Chunk and document types

`server/src/types/document.ts` defines `DocumentChunk` with chunk content, source metadata (`fileName`, `chunkIndex`, and `totalPages`), and an embedding represented as `number[]`. `processPDF` associates each embedding with the chunk at the same index.

### Pipeline integration

`server/src/services/document.service.ts` now performs the complete ingestion-to-embedding flow and returns `DocumentChunk[]`. This returns embedded chunks for storage by the Phase 3 Supabase integration.

### Embedding examples

`server/src/test-embedding.ts` calls the embedding service with sample sentences and reports embedding count, dimensions, and a short vector preview. `server/src/test-ollama.ts` demonstrates a direct request to Ollama's embed endpoint.

## Verification

The repository includes the embedding demonstration scripts. Run them from `server` with Ollama running and the embedding model available:

```text
npx tsx src/test-ollama.ts
npx tsx src/test-embedding.ts
```

The scripts exercise the local Ollama endpoint and service. They are demonstrations rather than automated assertions. The existing `npm run test:pipeline -- ./terms-and-condition.pdf` exercises the ingestion and chunking pipeline; it should be updated or supplemented with an Ollama-backed integration check to verify the full embedding pipeline.

## Current RAG scope

| Capability | State |
| --- | --- |
| PDF loading, extraction, and preprocessing | Implemented |
| Recursive text chunking and source metadata | Implemented |
| Local chunk embedding generation with Ollama | Implemented |
| Embeddings attached to returned chunks | Implemented |
| Persistent vector storage in Supabase | Implemented in Phase 3 |
| Query embedding and similarity retrieval | Implemented in Phase 3 |
| Prompt construction and grounded answer generation | Not implemented |
| API, UI, persistence, and deployment | Not present in the inspected project |

## Next phase

Use the Phase 3 storage and retrieval flow, then validate retrieval against representative questions before adding grounded answer generation.

## Current limitations

- Ollama URL and model name are hard-coded in the embedding service.
- The service validates the number of returned vectors but does not validate vector dimensions or numeric values.
- Phase 2 itself keeps results in memory; persistence and retrieval are provided by Phase 3.
- Grounded answer generation is not implemented.
- Embedding generation requires Ollama and the selected model to be installed and running locally.

## Relevant files

- `server/src/services/embedding.service.ts` - Ollama embedding client.
- `server/src/services/document.service.ts` - ingestion, chunking, and embedding orchestration.
- `server/src/types/document.ts` - chunk metadata and embedding types.
- `server/src/test-embedding.ts` - service-level embedding demonstration.
- `server/src/test-ollama.ts` - direct Ollama endpoint demonstration.
