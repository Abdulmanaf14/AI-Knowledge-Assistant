
import { recursiveSplit } from "./chunking/recursive-text-chunker.js";

const text = `
Retrieval-Augmented Generation (RAG) is a technique that combines information retrieval with large language models to generate more accurate and contextually relevant responses. Instead of relying entirely on the knowledge stored in a model during training, RAG retrieves relevant information from an external knowledge source before generating an answer. The process typically involves several stages, including document loading, text extraction, text cleaning, chunking, embedding generation, vector storage, similarity search, and response generation. During the chunking stage, large documents are divided into smaller pieces of text so that they can be processed efficiently by embedding models. Different chunking strategies can be used depending on the document structure and requirements. Fixed-size chunking divides text based on a predefined character or token limit, while recursive character splitting attempts to preserve meaningful boundaries such as paragraphs, sentences, and words. Overlapping chunks can also help maintain context between consecutive pieces of text. Once the chunks are created, embedding models convert them into numerical representations called vectors. These vectors are stored in a vector database, where similarity search can identify the most relevant chunks for a user's query. Finally, the retrieved chunks are passed to the language model as additional context, allowing it to generate responses grounded in the original documents.
`;

const chunks = recursiveSplit(text, 200, 50);

chunks.forEach((chunk, index) => {
  console.log(`\nChunk ${index + 1}`);
  console.log(chunk);
  console.log("Length:", chunk.length);
});
