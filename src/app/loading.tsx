import { Mascotte } from "@/components/ui";

export default function Chargement() {
  return (
    <main role="status" className="flex min-h-screen flex-col items-center justify-center gap-4">
      <Mascotte className="w-32 animate-pulse" />
      <p className="font-semibold">Chargement…</p>
    </main>
  );
}
