// Service worker AssoHUB : rend l'app installable et affiche /hors-ligne sans réseau.
// Seuls la page hors ligne, ses styles et les fichiers statiques versionnés sont mis en cache :
// aucune donnée d'asso (pages connectées, API) n'est stockée sur l'appareil.
const CACHE = "assohub-v1";
const HORS_LIGNE = "/hors-ligne";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const reponse = await fetch(HORS_LIGNE, { cache: "reload" });
      await cache.put(HORS_LIGNE, reponse.clone());
      // Styles et scripts de la page hors ligne, pour qu'elle s'affiche correctement sans réseau.
      const html = await reponse.text();
      const statiques = [...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
      await cache.addAll([...new Set([...statiques, "/icon.svg", "/icon-192.png"])]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cles = await caches.keys();
      await Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages : toujours le réseau ; sans réseau, la page hors ligne.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => (await caches.match(HORS_LIGNE)) ?? Response.error()));
    return;
  }

  // Fichiers statiques versionnés (immuables) : cache d'abord.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (trouve) =>
          trouve ??
          fetch(request).then((reponse) => {
            if (reponse.ok) {
              const copie = reponse.clone();
              caches.open(CACHE).then((c) => c.put(request, copie));
            }
            return reponse;
          }),
      ),
    );
  }
});
