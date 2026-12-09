
import { supabase } from "../lib/supabase.client.js";
import type { DocumentChunk } from "../types/document.js";

export async function storeDocumentChunks(
  chunks: DocumentChunk[]
) {
  if (chunks.length === 0) {
    return [];
  }

  const records = chunks.map((chunk) => ({
    content: chunk.content,
    file_name: chunk.metadata.fileName,
    chunk_index: chunk.metadata.chunkIndex,
    total_pages: chunk.metadata.totalPages,
    embedding: chunk.embedding,
  }));

  const { data, error } = await supabase
    .from("document_chunks")
    .insert(records)
    .select("id, file_name, chunk_index");

  if (error) {
    throw new Error(`Failed to store document chunks: ${error.message}`);
  }

  return data;
}
