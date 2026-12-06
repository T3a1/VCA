export const STATUTS = { a_faire: "À faire", en_cours: "En cours", fait: "Fait" } as const;
export type Statut = keyof typeof STATUTS;
