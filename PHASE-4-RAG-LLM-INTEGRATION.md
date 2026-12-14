# Phase 4: RAG and Ollama LLM Integration

## Status

Phase 4 connects Supabase similarity retrieval to local LLM answer generation. `answerQuestion(question, fileName?)` retrieves up to five document chunks, optionally scoped to a filename, keeps results whose distance is at most `0.50`, and sends their content with the question to Ollama's `llama3.2` chat model. If no chunks pass the threshold, the service returns a fixed fallback without calling the LLM.

This completes the retrieval-augmented question-answering path. The service is available through the chat endpoint documented in [Phase 5](PHASE-5-HTTP-API.md). No user interface is included.

## Flow

```text
Question -> Ollama embedding -> Supabase match_document_chunks RPC
         -> up to five matches -> optional filename filter -> distance <= 0.50 filter
         -> context + question -> Ollama llama3.2 -> answer
```

Document ingestion, embedding, and storage are covered in [Phase 1](PHASE-1-INGESTION-AND-CHUNKING.md), [Phase 2](PHASE-2-EMBEDDINGS.md), and [Phase 3](PHASE-3-SUPABASE-STORAGE-AND-RETRIEVAL.md).

## Implemented components

### RAG orchestration

`server/src/services/rag.service.ts` exports `answerQuestion(question, fileName?)`. It calls `searchSimilarChunks(question, 5, fileName)`, filters matches with `distance <= 0.50`, and passes the surviving chunk contents to `generateAnswer`. With no relevant chunks, it returns a fixed message that no relevant information was found and suggests contacting customer support.

The threshold is a hard-coded constant. Its meaning depends on the distance metric returned by the Supabase `match_document_chunks` RPC; the RPC should use a distance where lower values indicate closer matches for this cutoff to work as intended.

### LLM answer generation

`server/src/services/llm.service.ts` exports `generateAnswer(question, context)`. It formats each chunk as a separate context item and sends a non-streaming chat request to `http://localhost:11434/api/chat` using `llama3.2`. The system prompt instructs the model to answer concisely from supplied company context, avoid filling gaps with general knowledge, avoid inventing company details, and say when the documents do not contain the answer. HTTP errors are thrown with Ollama's response details.

The model name and URL are constants in the service. The prompt is guidance for the model and does not independently verify or guarantee factual correctness.

### Demonstration scripts

- `server/src/test-rag.ts` runs a sample question through retrieval and answer generation. It requires Ollama and the configured Supabase table/RPC, as well as the server environment variables described in Phase 3.
- `server/src/test-llm.ts` calls the LLM service with inline sample context. It requires Ollama and the `llama3.2` model, but does not require Supabase.

Run the scripts from the `server` directory:

```text
npx tsx src/test-llm.ts
npx tsx src/test-rag.ts
```

These are live-service demonstrations, not automated assertions.

## Current RAG scope

| Capability | State |
| --- | --- |
| PDF extraction, preprocessing, and chunking | Implemented in Phase 1 |
| Chunk and query embeddings | Implemented in Phase 2 |
| Supabase vector storage and similarity retrieval | Implemented in Phase 3 |
| Relevance filtering before generation | Implemented with fixed `0.50` distance threshold |
| Context-grounded answer generation | Implemented with Ollama `llama3.2` |
| HTTP API | Implemented in Phase 5 |
| User interface | Not implemented |

## Limitations

- Ollama must be running locally with `llama3.2` available; retrieval also needs the embedding model and Supabase configuration described in Phase 3.
- The retrieval threshold, chat model, and Ollama URL are hard-coded.
- The fallback suggests contacting customer support even though no retrieved support details are included. The model prompt itself says to provide contact details only when present in context.
- No conversation history, streaming, citation/source display, or answer evaluation is implemented.
- LLM output can still be inaccurate despite the context-only prompt.

## Relevant files

- `server/src/services/rag.service.ts` - retrieval filtering and orchestration.
- `server/src/services/llm.service.ts` - Ollama chat request and grounding prompt.
- `server/src/services/retrieval.service.ts` - query embedding and Supabase similarity search.
- `server/src/test-rag.ts` - end-to-end RAG demonstration.
- `server/src/test-llm.ts` - LLM-only demonstration with inline context.
