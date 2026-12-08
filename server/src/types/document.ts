
export interface DocumentMetadata {
  fileName: string;
  totalPages: number;
}

export interface ExtractedDocument {
  content: string;
  metadata: DocumentMetadata;
}

export interface DocumentChunk {
  content: string;
  metadata: {
    fileName: string;
    chunkIndex: number;
    totalPages: number;
  };
  embedding: number[];
}
