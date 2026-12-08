const PARAGRAPH_BREAK = /\n\s*\n/g;
const LINE_BREAK = /\n/g;
const SENTENCE_BREAK = /(?<!\d)[.!?](?:["')\]]*)\s+/g;

/**
 * Split text into source-ordered chunks. Chunk boundaries prefer paragraphs,
 * then sentences, then whitespace. Adjacent chunks overlap at a nearby word
 * boundary; the overlap therefore targets (rather than always equals) the
 * requested character count.
 */
export function recursiveSplit(
  text: string,
  chunkSize: number,
  chunkOverlap: number
): string[] {
  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new Error("Chunk size must be a positive integer");
  }
  if (
    !Number.isInteger(chunkOverlap) ||
    chunkOverlap < 0 ||
    chunkOverlap >= chunkSize
  ) {
    throw new Error("Chunk overlap must be an integer from 0 to chunkSize - 1");
  }

  const source = text.trim();
  if (!source) return [];

  const chunks: string[] = [];
  let start = 0;
  let coveredUntil = 0;

  while (start < source.length) {
    const hardEnd = Math.min(start + chunkSize, source.length);
    if (hardEnd === source.length) {
      chunks.push(source.slice(start));
      break;
    }

    const minimumProgress = Math.max(1, Math.floor((chunkSize - chunkOverlap) / 2));
    const end = chooseEnd(
      source,
      start,
      hardEnd,
      coveredUntil + minimumProgress
    );
    chunks.push(source.slice(start, end));
    coveredUntil = end;

    if (chunkOverlap === 0) {
      start = end;
      continue;
    }

    const targetStart = Math.max(start + 1, end - chunkOverlap);
    const nextStart = nearestWordBoundary(source, targetStart, end - 1, start + 1);
    // Always make forward progress, including for unusually long words.
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}

function chooseEnd(
  text: string,
  start: number,
  hardEnd: number,
  minimumEnd: number
): number {
  minimumEnd = Math.min(hardEnd, Math.max(start + 1, minimumEnd));
  const window = text.slice(start, hardEnd);

  const paragraphEnds = matchEnds(window, PARAGRAPH_BREAK, start);
  const lineEnds = matchEnds(window, LINE_BREAK, start);
  const sentenceEnds = matchEnds(window, SENTENCE_BREAK, start).filter(
    (position) => !isAbbreviationBoundary(window, position - start)
  );
  const wordEnds = whitespaceEnds(window, start);

  // Avoid tiny chunks when a short paragraph or sentence occurs near start.
  for (const candidates of [paragraphEnds, lineEnds, sentenceEnds, wordEnds]) {
    const eligible = candidates.filter((position) => position >= minimumEnd);
    if (eligible.length > 0) return eligible[eligible.length - 1];
  }

  // No nearby separator (for example, a long URL or identifier): hard split.
  return hardEnd;
}

function matchEnds(
  text: string,
  pattern: RegExp,
  offset: number
): number[] {
  const positions: number[] = [];
  for (const match of text.matchAll(pattern)) {
    positions.push(offset + match.index! + match[0].length);
  }
  return positions;
}

function isAbbreviationBoundary(text: string, position: number): boolean {
  const precedingText = text.slice(0, position).trimEnd();
  return /(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e)\.$/i.test(
    precedingText
  );
}

function whitespaceEnds(text: string, offset: number): number[] {
  const positions: number[] = [];
  for (let index = 0; index < text.length; index++) {
    if (!/\s/.test(text[index])) continue;

    const beforeBoundary = text.slice(0, index).replace(/\s+$/, "");
    // Keep numbered section labels (for example, "2. Definitions") intact.
    if (/(?:^|\n)\s*\d+\.$/.test(beforeBoundary)) continue;

    positions.push(offset + index + 1);
  }
  return positions;
}

/** Select the closest boundary after whitespace; hard-split only if needed. */
function nearestWordBoundary(
  text: string,
  target: number,
  maximum: number,
  minimum: number
): number {
  let boundary = -1;
  let distance = Number.POSITIVE_INFINITY;

  for (
    let index = Math.max(minimum, target - 80);
    index <= Math.min(maximum, target + 80);
    index++
  ) {
    if (!/\s/.test(text[index - 1] ?? "")) continue;
    const currentDistance = Math.abs(index - target);
    if (currentDistance < distance) {
      boundary = index;
      distance = currentDistance;
    }
  }

  return boundary >= 0 ? boundary : target;
}
