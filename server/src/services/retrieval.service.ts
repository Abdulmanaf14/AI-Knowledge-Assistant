
import { supabase } from "../lib/supabase.client.js";
import { generateEmbeddings } from "./embedding.service.js";

export interface RetrievedChunk {
  id: string;
  content: string;
  file_name: string;
  chunk_index: number;
  distance: number;
}

export async function searchSimilarChunks(
  question: string,
  matchCount: number = 5,
  fileName?: string
): Promise<RetrievedChunk[]> {
  const [queryEmbedding] = await generateEmbeddings([question]);

  const { data, error } = fileName
    ? await supabase.rpc("match_document_chunks_filtered", {
        query_embedding: queryEmbedding,
        match_count: matchCount,
        p_file_name: fileName,
      })
    : await supabase.rpc("match_document_chunks", {
        query_embedding: queryEmbedding,
        match_count: matchCount,
      });

  if (error) {
    throw new Error(`Similarity search failed: ${error.message}`);
  }

  return data ?? [];
}
