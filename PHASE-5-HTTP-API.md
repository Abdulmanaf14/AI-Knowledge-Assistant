# Phase 5: HTTP API

## Status

Phase 5 exposes the existing PDF ingestion and RAG chat services through an Express API. It provides PDF upload, question answering, and a health check. There is no authentication, conversation history, or UI in this phase.

## Start the server

From the `server` directory, configure the environment values required by Phases 2-4, including `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Ollama must be running with the embedding and chat models used by the services. Supabase must have the `document_chunks` table and both retrieval RPCs described in [Phase 3](PHASE-3-SUPABASE-STORAGE-AND-RETRIEVAL.md).

```text
npm install
npm run dev
```

The server listens on port `3000` by default. Set `PORT` to choose another port. CORS is enabled for all origins in the current implementation.

## Endpoints

### `GET /api/health`

Returns a simple process health response. It does not check Supabase or Ollama connectivity.

```json
{
  "success": true,
  "message": "AI Knowledge Assistant API is running."
}
```

### `POST /api/documents/upload`

Uploads one PDF as `multipart/form-data`, with the file in the `file` field. Files are limited to 10 MiB. The API checks the MIME type, `.pdf` extension, and PDF signature, then extracts text, chunks it, generates embeddings, and stores chunks in Supabase.

Example:

```sh
curl -X POST http://localhost:3000/api/documents/upload \
  -F "file=@./document.pdf"
```

Success (`201`):

```json
{
  "success": true,
  "message": "Document uploaded and processed successfully.",
  "data": {
    "fileName": "document.pdf",
    "totalChunks": 8,
    "storedChunks": 8
  }
}
```

Errors include `400` for missing/non-PDF/invalid-signature/oversized files and `422` when the PDF contains no extractable text. Processing or storage failures return a generic `500` response; details are logged server-side.

### `POST /api/chat/ask`

Accepts JSON with a non-empty `question`. An optional `fileName` restricts retrieval to a specific uploaded PDF. The filtered form requires the `match_document_chunks_filtered` Supabase RPC. The response includes the generated answer and source filenames, chunk indexes, and retrieval distances.

Request:

```json
{
  "question": "What is the document's retention period?",
  "fileName": "document.pdf"
}
```

Example:

```sh
curl -X POST http://localhost:3000/api/chat/ask \
  -H "Content-Type: application/json" \
  -d '{"question":"What is the document retention period?"}'
```

Success (`200`):

```json
{
  "success": true,
  "data": {
    "answer": "The retention period is ...",
    "sources": [
      {
        "fileName": "document.pdf",
        "chunkIndices": [2, 3],
        "distances": [0.21, 0.29]
      }
    ]
  }
}
```

An invalid or missing question returns `400`. If no chunks meet the RAG relevance threshold, the API returns `200` with the fallback answer and an empty `sources` array. Retrieval or model failures return a generic `500` response.

## Implementation

- `server/src/app.ts` configures middleware, routes, and error handling.
- `server/src/server.ts` loads environment variables and starts the listener.
- `server/src/routes/` defines upload and chat routes.
- `server/src/controllers/` validates requests and formats responses.
- `server/src/middleware/error.middleware.ts` normalizes upload and server errors.

## Current limitations

- The API has no authentication, rate limiting, or per-user document isolation.
- Uploaded chunks are appended; re-uploading the same filename can create duplicates.
- CORS accepts requests from any origin.
- The health endpoint checks only that the HTTP process responds.
- A filename filter depends on the database-side `match_document_chunks_filtered` function; its SQL is not included in this repository.
- Chat retrieves at most five chunks and filters with a fixed distance threshold of `0.50`.
