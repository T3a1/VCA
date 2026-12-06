"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Case } from "@/components/ui";
import { NotesLive } from "./NotesLive";
import { signalerPresence } from "./presence";

/** Visio Jitsi de la réunion. Les deux URL sont calculées côté serveur (le secret ne quitte jamais le serveur). */
export function Visio({ reunionId, urls, bureau }: { reunionId: string; urls: { avecCamera: string; sansCamera: string }; bureau: boolean }) {
  const [ouverte, setOuverte] = useState(false);
  const [camera, setCamera] = useState(false);
  const cadre = useRef<HTMLIFrameElement>(null);
  const url = camera ? urls.avecCamera : urls.sansCamera;

  useEffect(() => {
    if (ouverte) cadre.current?.focus();
  }, [ouverte]);

  return (
    <div className="flex flex-col gap-3">
      {ouverte ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="flex min-w-0 flex-col gap-3">
          <iframe
            ref={cadre}
            src={url}
            title="Visioconférence de la réunion"
            allow="camera; microphone; display-capture; autoplay; fullscreen"
            allowFullScreen
            className="h-[78vh] min-h-96 w-full rounded-carte border border-trait bg-brun"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="secondaire" aria-expanded onClick={() => setOuverte(false)}>
              Quitter
            </Button>
            <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
              Ouvrir dans un nouvel onglet
            </a>
          </div>
          </div>
          <NotesLive reunionId={reunionId} bureau={bureau} />
        </div>
      ) : (
        <>
          <p className="text-brun/70">
            Salle privée, réservée aux membres de l&apos;asso. Micro et caméra se règlent avant d&apos;entrer.
          </p>
          <Case checked={camera} onChange={(e) => setCamera(e.target.checked)}>
            Rejoindre avec la caméra
          </Case>
          <Button type="button" className="self-start" aria-expanded={false} onClick={() => {
              setOuverte(true);
              void signalerPresence(reunionId);
            }}
          >
            Rejoindre la visio
          </Button>
        </>
      )}
    </div>
  );
}
