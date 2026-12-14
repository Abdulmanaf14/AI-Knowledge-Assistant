
import { searchSimilarChunks } from "./retrieval.service.js";
import { generateAnswer } from "./llm.service.js";

const SIMILARITY_THRESHOLD = 0.35;

export async function answerQuestion(question: string): Promise<string> {
  // 1. Retrieve matching chunks
  const matchingChunks = await searchSimilarChunks(question, 5);

  // 2. Filter chunks based on relevance
  const relevantChunks = matchingChunks.filter(
    (chunk) => chunk.distance <= SIMILARITY_THRESHOLD
  );

  // 3. Return fallback if no relevant information is found
  if (relevantChunks.length === 0) {
    return "Sorry, I couldn't find relevant information in the available company documents. Please contact customer support for assistance.";
  }

  // 4. Extract relevant content
  const context = relevantChunks.map((chunk) => chunk.content);

  // 5. Generate the final answer
  const answer = await generateAnswer(question, context);

  return answer;
}
