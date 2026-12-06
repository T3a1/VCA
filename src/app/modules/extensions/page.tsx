import { redirect } from "next/navigation";
import { Alerte, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { EXTENSIONS } from "@/lib/extensions";
import { extensionsDeLAsso } from "@/lib/extensions/serveur";
import { webhookAsso } from "@/lib/discord";
import { Carte } from "./Carte";

export default async function PageExtensions() {
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const { role } = await requireMember(asso.id);
  const branchees = await extensionsDeLAsso(asso.id);
  const gere = role === "bureau" || role === "admin_espace";
  // Discord déjà relié par les paramètres de l'asso, avant les extensions : on le montre comme branché.
  const ancienDiscord = !branchees.some((e) => e.id === "discord") && gere && Boolean(await webhookAsso(asso.id));

  return (
    <div className="flex flex-col gap-6">
      <Titre icone="reglage" sousTitre={`Branche les services que ${asso.nom} utilise déjà.`}>
        Modules
      </Titre>
      <Onglets
        label="Store"
        actif="/modules/extensions"
        onglets={[
          { href: "/modules", label: "Modules" },
          { href: "/modules/extensions", label: "Extensions" },
        ]}
      />
      {!gere && <Alerte>Seul le bureau peut brancher ou débrancher un service.</Alerte>}
      <p className="text-sm">Les adresses secrètes (webhooks) sont gardées côté serveur : elles ne s’affichent plus après l’enregistrement.</p>
      {EXTENSIONS.length === 0 ? (
        <EtatVide>Aucune extension disponible.</EtatVide>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {EXTENSIONS.map((e) => {
            const reglee = branchees.find((b) => b.id === e.id);
            const etat = reglee
              ? { actif: reglee.actif, config: reglee.config, secretsDefinis: reglee.secretsDefinis }
              : e.id === "discord" && ancienDiscord
                ? { actif: true, config: {}, secretsDefinis: ["webhook"], ancien: true }
                : null;
            return (
              <li key={e.id}>
                <Carte extension={e} etat={etat} gere={gere} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
