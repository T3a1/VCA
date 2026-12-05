export { askClaude, CLAUDE_MODEL } from "./claude";
export type { ChatMessage } from "./claude";
export { embedDocuments, embedQuery, EMBEDDING_DIMS } from "./embeddings";
export { searchChunks } from "./search";
export type { MatchedChunk, LecteurRole } from "./search";
export { genererWiki, genererFiches } from "./wiki";
export type { WikiCategorie, WikiFicheGeneree } from "./wiki";
export { askMemory, askMemoryStream } from "./memory";
export type { EchangePrecedent, FluxMemoire, MemoryAnswer, MemorySource } from "./memory";
