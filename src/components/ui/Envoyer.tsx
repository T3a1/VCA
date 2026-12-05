"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./Button";

/** Bouton de formulaire avec état « en cours » (à placer dans un <form action>). */
export function Envoyer({ children, enCours = "En cours…" }: { children: React.ReactNode; enCours?: string }) {
  const { pending } = useFormStatus();
  return <Button disabled={pending}>{pending ? enCours : children}</Button>;
}
