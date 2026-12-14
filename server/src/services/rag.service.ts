
import { searchSimilarChunks } from "./retrieval.service.js";
import { generateAnswer } from "./llm.service.js";

const SIMILARITY_THRESHOLD = 0.35;

export interface AnswerSource {
  fileName: string;
  chunkIndices: number[];
  distances: number[];
}

export interface RAGResponse {
  answer: string;
  sources: AnswerSource[];
}

const FALLBACK_MESSAGE =
  "Sorry, I couldn't find relevant information in the available company documents. Please contact customer support for assistance.";

export async function answerQuestion(
  question: string
): Promise<RAGResponse> {

  // 1. Retrieve matching chunks
  const matchingChunks = await searchSimilarChunks(question, 5);

  // 2. Filter chunks based on relevance
  const relevantChunks = matchingChunks.filter(
    (chunk) => chunk.distance <= SIMILARITY_THRESHOLD
  );

  // 3. Return fallback if no relevant chunks exist
  if (relevantChunks.length === 0) {
    return {
      answer: FALLBACK_MESSAGE,
      sources: [],
    };
  }

  // 4. Group chunks by document
  const groupedChunks = new Map<
    string,
    typeof relevantChunks
  >();

  for (const chunk of relevantChunks) {
    const existing = groupedChunks.get(chunk.file_name) ?? [];
    existing.push(chunk);
    groupedChunks.set(chunk.file_name, existing);
  }

  // 5. Sort chunks within each document
  const orderedChunks = Array.from(groupedChunks.values())
    .flatMap((chunks) =>
      chunks.sort((a, b) => a.chunk_index - b.chunk_index)
    );

  // 6. Prepare context for the LLM
  const context = orderedChunks.map((chunk) => ({
    fileName: chunk.file_name,
    chunkIndex: chunk.chunk_index,
    content: chunk.content,
  }));

  // 7. Generate the answer
  const answer = await generateAnswer(question, context);

  // 8. Prepare source information
 const sources: AnswerSource[] = Array.from(
  groupedChunks.entries()
).map(([fileName, chunks]) => {
  const sortedChunks = [...chunks].sort(
    (a, b) => a.chunk_index - b.chunk_index
  );

  return {
    fileName,
    chunkIndices: sortedChunks.map(
      (chunk) => chunk.chunk_index
    ),
    distances: sortedChunks.map(
      (chunk) => chunk.distance
    ),
  };
});

  return {
    answer,
    sources,
  };
}
