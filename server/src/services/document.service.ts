
import { loadPDF } from "../ingestion/pdf-loader.js";
import { preprocessPDFText } from "../ingestion/pdf-text-preprocessor.js";
import { recursiveSplit } from "../chunking/recursive-text-chunker.js";
import { generateEmbeddings } from "./embedding.service.js";

import type { DocumentChunk } from "../types/document.js";

export async function processPDF(
  fileBuffer: Buffer,
  fileName: string
): Promise<DocumentChunk[]> {

  // 1. Extract text from PDF
  const document = await loadPDF(fileBuffer, fileName);

  // 2. Clean PDF text
  const cleanText = preprocessPDFText(document.content);

  // 3. Split text into chunks
  const chunks = recursiveSplit(cleanText, 1000, 150);

  // 4. Generate embeddings for all chunks
  const embeddings = await generateEmbeddings(chunks);

  // 5. Attach metadata and embeddings
  const structuredChunks: DocumentChunk[] = chunks.map(
    (content, index) => ({
      content,
      metadata: {
        fileName,
        chunkIndex: index,
        totalPages: document.metadata.totalPages
      },
      embedding: embeddings[index]
    })
  );

  return structuredChunks;
}
