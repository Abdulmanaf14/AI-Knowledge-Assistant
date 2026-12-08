
async function main() {
  const response = await fetch("http://localhost:11434/api/embed", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "nomic-embed-text",
      input: "How can I reset my password?",
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama error: ${response.status} ${await response.text()}`);
  }

  const result = await response.json();

  const embedding = result.embeddings[0];

  console.log("Embedding dimensions:", embedding.length);
  console.log("First five values:", embedding.slice(0, 5));
}

main().catch(console.error);
