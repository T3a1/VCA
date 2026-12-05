export { askClaude, CLAUDE_MODEL } from "./claude";
export type { ChatMessage } from "./claude";
export { embedDocuments, embedQuery, EMBEDDING_DIMS } from "./embeddings";
export { searchChunks } from "./search";
export type { MatchedChunk, LecteurRole } from "./search";
export { genererWiki, genererFiches } from "./wiki";
export type { WikiCategorie, WikiFicheGeneree } from "./wiki";
export { askMemory } from "./memory";
export type { EchangePrecedent, MemoryAnswer, MemorySource } from "./memory";
