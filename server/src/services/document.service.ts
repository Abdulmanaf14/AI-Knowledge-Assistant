
import { loadPDF } from "../ingestion/pdf-loader.js";
import { preprocessPDFText } from "../ingestion/pdf-text-preprocessor.js";
import { recursiveSplit } from "../chunking/recursive-text-chunker.js";
import { generateEmbeddings } from "./embedding.service.js";
import type { DocumentChunk } from "../types/document.js";

export async function processPDF(
  fileBuffer: Buffer,
  fileName: string
): Promise<DocumentChunk[]> {
  const document = await loadPDF(fileBuffer, fileName);
  const cleanText = preprocessPDFText(document.content);
  const chunks = recursiveSplit(cleanText, 1000, 150);
  const embeddings = await generateEmbeddings(chunks);
  return chunks.map((content, index) => ({
    content,
    metadata: {
      fileName,
      chunkIndex: index,
      totalPages: document.metadata.totalPages,
    },
    embedding: embeddings[index],
  }));
}
