// Service Worker: hält alle Dateien auf dem Handy vor, damit das Spiel auch ohne Empfang läuft.
// Jede Antwort kommt sofort aus dem Speicher und wird im Hintergrund aufgefrischt.
// Änderungen an der Seite sind deshalb beim zweiten Aufruf zu sehen.
// Wer eine Datei hinzufügt, trägt sie hier ein. test.js prüft, dass die Liste stimmt.
const SPEICHER = "bierpong";
const DATEIEN = [
  "./", "druck.html", "stil.css", "app.js", "karten.js", "logik.js",
  "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png",
  "schrift/anybody.woff2",
  "qr/s.svg", "qr/t.svg", "qr/c.svg", "qr/k.svg", "qr/start.svg", "qr/david.svg",
];

self.addEventListener("install", e => e.waitUntil(caches.open(SPEICHER).then(speicher => speicher.addAll(DATEIEN)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const anfrage = e.request;
  if (anfrage.method !== "GET" || new URL(anfrage.url).origin !== location.origin) return;
  const adresse = anfrage.url.split(/[?#]/)[0]; // ?k=s und ?p=turnier sind dieselbe Datei
  const antwort = caches.open(SPEICHER).then(async speicher => {
    const gespeichert = await speicher.match(adresse);
    const frisch = fetch(adresse).then(neu => {
      // Weitergeleitete Antworten darf der Browser für Seitenaufrufe nicht aus dem Speicher nehmen.
      if (neu.ok && !neu.redirected) speicher.put(adresse, neu.clone());
      return neu;
    });
    if (!gespeichert) return frisch;
    e.waitUntil(frisch.catch(() => {})); // offline: dann bleibt es beim gespeicherten Stand
    return gespeichert;
  });
  e.respondWith(antwort);
});
