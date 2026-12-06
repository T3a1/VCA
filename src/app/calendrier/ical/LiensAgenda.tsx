import { lienGoogle, type EvenementIcal } from "./format";

const style = "rounded-bouton border border-trait bg-papier px-3 py-1 font-semibold hover:bg-sable";

export function LiensAgenda({ evenement }: { evenement: EvenementIcal }) {
  return (
    <div className="flex flex-wrap gap-2">
      <a className={style} href={lienGoogle(evenement)} target="_blank" rel="noopener noreferrer">
        Ajouter à Google Agenda
      </a>
      <a className={style} href={`/calendrier/ical?evenement=${evenement.id}`}>
        Télécharger (.ics)
      </a>
    </div>
  );
}
