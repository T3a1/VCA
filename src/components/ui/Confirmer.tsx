"use client";

import { useRef, useState, type ButtonHTMLAttributes } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

/** Bouton de formulaire qui demande confirmation dans une modale avant d'envoyer (name/value conservés). */
export function Confirmer({
  question,
  titre = "Confirmer",
  confirmation = "Confirmer",
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { question: string; titre?: string; confirmation?: string }) {
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);
  const valide = useRef(false);

  return (
    <>
      <Button
        ref={bouton}
        variant="secondaire"
        {...props}
        type="submit"
        onClick={(e) => {
          onClick?.(e);
          if (valide.current) return;
          e.preventDefault();
          setOuvert(true);
        }}
      />
      <Modal ouvert={ouvert} onFermer={() => setOuvert(false)} titre={titre}>
        <p className="mb-4">{question}</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondaire" onClick={() => setOuvert(false)}>
            Annuler
          </Button>
          <Button
            type="button"
            onClick={() => {
              setOuvert(false);
              valide.current = true;
              if (bouton.current?.form) bouton.current.form.requestSubmit(bouton.current);
              valide.current = false;
            }}
          >
            {confirmation}
          </Button>
        </div>
      </Modal>
    </>
  );
}
