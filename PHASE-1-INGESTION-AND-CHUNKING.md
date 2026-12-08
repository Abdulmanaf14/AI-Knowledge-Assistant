# Phase 1: PDF Ingestion and Text Chunking

## Status

The project has a working local PDF-to-chunks pipeline. It extracts text and page count, removes recurring PDF page counters, splits cleaned text into overlapping chunks, and attaches basic source metadata. The uploaded `terms-and-condition.pdf` passes the pipeline's content-boundary checks. Phase 2 extends this pipeline with local embedding generation; see [Phase 2: Embeddings and Vector Generation](PHASE-2-EMBEDDINGS.md).

This completes the ingestion and chunking foundation. Embedding generation is covered in Phase 2. Vector storage, retrieval, and LLM answer generation are not implemented, so this is not yet an end-to-end RAG application.

## Pipeline

```text
PDF file path -> Buffer -> PDF text extraction -> PDF text preprocessing
             -> paragraph/line/sentence/word-aware chunking -> metadata-bearing chunks
```

The orchestration function is `processPDF` in `server/src/services/document.service.ts`. Chunk size is 1000 characters and overlap targets 150 characters. Both settings are measured in characters, not model tokens.

## Implemented components

### PDF extraction

`server/src/ingestion/pdf-loader.ts` exports `loadPDF(fileBuffer, fileName)`. It uses `pdf-parse` to return trimmed text, filename, and total page count. The parser is destroyed in a `finally` block.

The loader does not retain page-level text positions, document title/author metadata, table structure, or layout. OCR for scanned or image-only PDFs is not implemented.

### PDF preprocessing

`server/src/ingestion/pdf-text-preprocessor.ts` exports `preprocessPDFText`. This separate stage normalizes line endings, removes standalone `Page 2 of 5` and `-- 2 of 5 --` counters (including paired counters on one line), collapses excessive blank lines, and trims the result. PDF-specific cleanup stays outside the chunker.

### Recursive chunking

`server/src/chunking/recursive-text-chunker.ts` exports `recursiveSplit(text, chunkSize, chunkOverlap)`. It validates integer size and overlap settings, prefers paragraph breaks, line breaks, sentence endings, and then whitespace boundaries, and hard-splits only when it cannot find a suitable separator within the size limit. The sentence-boundary check excludes common abbreviations such as `Dr.`, `Mr.`, `e.g.`, and `i.e.`. Numbered section labels such as `2. Definitions` are kept together when selecting whitespace boundaries.

Each chunk is a contiguous slice of the cleaned text. The next chunk starts near the previous chunk's end minus the requested overlap, adjusted to a nearby word boundary. A minimum-progress rule ensures each chunk contributes new source text, and overlap selection cannot place the next start at the previous end. This keeps overlap close to 150 characters while avoiding mid-word starts where possible and preventing overlap-only chunks. The splitter returns an empty array for empty or whitespace-only input.

The splitter does not parse semantic document structure, tables, or code. Very long unbroken strings may require a hard split.

### Fixed-window chunking

`server/src/chunking/text-chunker.ts` exports a simpler fixed-window `splitText` helper. It validates settings, advances by `chunkSize - chunkOverlap`, and stops after the final source characters so it does not emit a trailing overlap-only chunk. The PDF pipeline uses the recursive splitter.

### Chunk metadata and pipeline runner

`server/src/types/document.ts` defines `DocumentMetadata`, `ExtractedDocument`, and `DocumentChunk`. Each returned chunk includes content, filename, zero-based chunk index, and total page count. Page ranges, stable document IDs, and character offsets are not currently included.

`server/src/test-pipeline.ts` runs the integrated pipeline using the input file's basename for chunk metadata. It uses the same PDF loader and text preprocessor to produce the normalized source used for its coverage checks. Assertions check chunk limits, exact source slices and positions, no gaps, forward progress, final-source coverage, overlap distance, available whitespace boundaries, PDF page counters, long unbroken input, and the `Dr. Smith` abbreviation case. The other `test-*.ts` scripts are runnable demonstrations of extraction and chunking.

## Verification

Run from the `server` directory:

```text
npm run test:pipeline -- ./terms-and-condition.pdf
npm run test:chunk
npm run test:recursive
npm test
npx tsc --noEmit
```

The command `npm run test:pipeline -- ./terms-and-condition.pdf` completed with 10 chunks. Their lengths were 969, 719, 965, 995, 977, 903, 917, 998, 989, and 755 characters. Measured consecutive overlaps were 147, 151, 149, 152, 149, 151, 154, 150, and 150 characters. Assertions passed for source coverage, page-counter cleanup, the long unbroken-string case, and sentence abbreviations; there were no failed assertions. `npx tsc --noEmit` also completed successfully.

## Current RAG scope

| Capability | State |
| --- | --- |
| PDF loading and text extraction | Implemented |
| PDF page-counter cleanup | Implemented |
| Fixed-window and recursive text chunking | Implemented |
| Chunk overlap and source metadata | Implemented |
| Embedding generation | Implemented in Phase 2 |
| Embeddings attached to chunks | Implemented in Phase 2 |
| Vector storage and indexing | Not implemented |
| Query embedding and similarity retrieval | Not implemented |
| Prompt construction and answer generation | Not implemented |
| API, UI, persistence, and deployment | Not present in the inspected project |

## Suggested next phase

Continue with Phase 2's next steps: persist vectors with source metadata and implement query embedding and similarity retrieval. Extraction failures, scanned PDFs/OCR, and broader Unicode and layout cases also remain useful ingestion improvements.

## Current limitations

- Overlap targets 150 characters but is approximate because starts are aligned to whitespace when a suitable boundary exists.
- A long unbroken string may be split at a character boundary because it has no whitespace boundary.
- Abbreviation handling is heuristic and only covers the listed common forms; initials, uncommon abbreviations, and other languages may need additional cases.
- Page-counter cleanup recognizes the supported line-oriented formats. Other headers, footers, or counters mixed with additional text may remain.
- Preprocessing normalizes whitespace and removes page furniture, so coverage validation applies to the normalized source rather than raw extracted PDF bytes.
- Chunks do not retain page ranges or character offsets, and OCR for scanned PDFs is not implemented.

## Relevant files

- `server/src/ingestion/pdf-loader.ts` - PDF extraction.
- `server/src/ingestion/pdf-text-preprocessor.ts` - PDF artifact cleanup.
- `server/src/chunking/recursive-text-chunker.ts` - boundary-aware chunking.
- `server/src/chunking/text-chunker.ts` - fixed-window chunking.
- `server/src/services/document.service.ts` - pipeline orchestration.
- `server/src/types/document.ts` - shared document and chunk types.
- `server/src/test-pipeline.ts` - integrated pipeline and boundary assertions.
