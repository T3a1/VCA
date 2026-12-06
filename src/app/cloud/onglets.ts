/** Onglets du cloud. `assoId` garde l'asso choisie dans l'adresse ; les accès ne s'adressent qu'au bureau et aux anciens. */
export function ongletsCloud(assoId: string | null | undefined, role: string) {
  const suite = assoId ? `?asso=${assoId}` : "";
  const onglets = [{ href: `/cloud${suite}`, label: "Documents" }];
  if (role === "bureau" || role === "ancien") onglets.push({ href: `/cloud/acces${suite}`, label: "Accès à transmettre" });
  if (role === "bureau") onglets.push({ href: `/cloud/corbeille${suite}`, label: "Corbeille" });
  return onglets;
}
