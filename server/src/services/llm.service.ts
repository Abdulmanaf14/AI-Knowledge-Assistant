
const OLLAMA_CHAT_URL = "http://localhost:11434/api/chat";
const CHAT_MODEL = "llama3.2";

export async function generateAnswer(
  question: string,
  context: string[]
): Promise<string> {
  const formattedContext = context
    .map((chunk, index) => `Context ${index + 1}:\n${chunk}`)
    .join("\n\n");

  const response = await fetch(OLLAMA_CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      stream: false,
      messages: [
        {
          role: "system",
          content: `
You are a company knowledge assistant.

Follow these rules:
1. Answer using only the provided company context.
2. Do not use general knowledge to fill missing information.
3. Do not invent company policies, facts, or contact details.
4. Give a direct and concise answer.
5. If the context does not contain the answer,
   say that the information is not available
   in the company documents.
6. Only provide customer support contact details
   if they are present in the context.
          `,
        },
        {
          role: "user",
          content: `
Company Context:
${formattedContext}

Question:
${question}
          `,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Ollama chat error: ${response.status} ${await response.text()}`
    );
  }

  const result = await response.json() as {
    message: { content: string };
  };

  return result.message.content;
}
