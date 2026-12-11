// Service Worker: hält alle Dateien auf dem Handy vor, damit das Spiel auch ohne Empfang läuft.
// Mit Empfang kommt jede Datei frisch aus dem Netz, Änderungen an der Seite sind also sofort zu sehen.
// Ohne Empfang oder bei lahmem Netz springt der gespeicherte Stand ein.
// Wer eine Datei hinzufügt, trägt sie hier ein. test.js prüft, dass die Liste stimmt.
const SPEICHER = "bierpong";
const GEDULD = 1500; // so viele Millisekunden darf das Netz brauchen, bevor der gespeicherte Stand gezeigt wird
const DATEIEN = [
  "./", "druck.html", "stil.css", "app.js", "karten.js", "logik.js",
  "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png",
  "schrift/anybody.woff2", "fremd/jsqr.js",
  "qr/s.svg", "qr/t.svg", "qr/c.svg", "qr/k.svg", "qr/start.svg", "qr/david.svg", "qr/leiter.svg",
];

self.addEventListener("install", e => e.waitUntil(caches.open(SPEICHER).then(speicher => speicher.addAll(DATEIEN)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

// Seiten, die aus der App heraus geöffnet wurden: Sie und ihre Dateien kommen sofort aus dem Speicher.
const sofort = new Set();

self.addEventListener("fetch", e => {
  const anfrage = e.request;
  // Nur die eigenen Dateien. Alles andere, etwa der Härtegrad, geht unverändert ins Netz.
  if (anfrage.method !== "GET" || !anfrage.url.startsWith(self.registration.scope)) return;
  const adresse = anfrage.url.split(/[?#]/)[0]; // ?k=s und ?p=turnier sind dieselbe Datei
  // Ein Tipp in der Leiste soll nicht aufs Netz warten. Von außen (Sticker, Neuladen) zählt erst der frische Stand.
  const seite = anfrage.mode === "navigate";
  const innen = seite ? anfrage.referrer.startsWith(self.registration.scope) && anfrage.cache === "default" : sofort.has(e.clientId);
  if (seite && innen && e.resultingClientId) { if (sofort.size > 50) sofort.clear(); sofort.add(e.resultingClientId); }
  e.respondWith(caches.open(SPEICHER).then(async speicher => {
    const gespeichert = await speicher.match(adresse);
    // "no-cache" fragt den Server, ob sich die Datei geändert hat, statt dem Zwischenspeicher des Browsers zu glauben.
    const frisch = fetch(adresse, { cache: "no-cache" }).then(neu => {
      // Die Seite ist umgezogen: Seitenaufrufe gehen an die neue Adresse, mit ?k=s und allem dahinter.
      if (neu.redirected && seite) return Response.redirect(neu.url + anfrage.url.slice(adresse.length));
      // Weitergeleitete Antworten darf der Browser für Seitenaufrufe nicht aus dem Speicher nehmen.
      if (neu.ok && !neu.redirected) speicher.put(adresse, neu.clone());
      if (neu.status === 404) speicher.delete(adresse); // die Datei gibt es nicht mehr
      return neu.status < 500 || !gespeichert ? neu : gespeichert; // Störung beim Server: lieber der gespeicherte Stand
    });
    if (!gespeichert) return frisch;
    e.waitUntil(frisch.catch(() => {})); // auch wenn der Speicher schneller war, wird er im Hintergrund aufgefrischt
    if (innen) return gespeichert; // der frische Stand gilt ab dem nächsten Seitenwechsel
    return Promise.race([frisch.catch(() => gespeichert), new Promise(fertig => setTimeout(fertig, GEDULD, gespeichert))]);
  }));
});
