
import { splitText } from "./chunking/text-chunker.js";

const text = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const chunks = splitText(text, 10, 2);

console.log("Total chunks:", chunks.length);

chunks.forEach((chunk, index) => {
  console.log(`Chunk ${index + 1}:`, chunk);
});
