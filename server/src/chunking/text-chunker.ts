
export function splitText(
  text: string,
  chunkSize: number,
  chunkOverlap: number
): string[] {

  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new Error("Chunk size must be greater than 0");
  }

  if (
    !Number.isInteger(chunkOverlap) ||
    chunkOverlap < 0 ||
    chunkOverlap >= chunkSize
  ) {
    throw new Error(
      "Chunk overlap must be >= 0 and less than chunk size"
    );
  }

  if (text.length === 0) return [];

  const chunks: string[] = [];
  const step = chunkSize - chunkOverlap;

  for (let start = 0; start < text.length;) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push(text.slice(start, end));
    if (end === text.length) break;
    start += step;
  }

  return chunks;
}
