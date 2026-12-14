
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
  matchCount: number = 5
): Promise<RetrievedChunk[]> {
  // 1. Generate embedding for the user's question
  const [queryEmbedding] = await generateEmbeddings([question]);

  // 2. Search for similar chunks in Supabase
  const { data, error } = await supabase.rpc(
    "match_document_chunks",
    {
      query_embedding: queryEmbedding,
      match_count: matchCount,
    }
  );

  if (error) {
    throw new Error(`Similarity search failed: ${error.message}`);
  }

  // 3. Return matching chunks
  return data;
}
