
const OLLAMA_URL = "http://localhost:11434/api/embed";
const EMBEDDING_MODEL = "nomic-embed-text";

export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      input: texts,
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Ollama embedding error: ${response.status} ${await response.text()}`
    );
  }

  const result = await response.json() as {
    embeddings: number[][];
  };

  if (result.embeddings.length !== texts.length) {
    throw new Error("Embedding count does not match input text count");
  }

  return result.embeddings;
}
