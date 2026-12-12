// Oberfläche von Davids Bierpong. Karten stehen in karten.js, die Rechenregeln in logik.js.

const $ = id => document.getElementById(id);
const el = (tag, attrs = {}, ...kinder) => {
  const e = document.createElement(tag);
  for (const [name, wert] of Object.entries(attrs)) e.setAttribute(name, wert);
  e.append(...kinder);
  return e;
};
// Der Speicher kann fehlen (privater Modus). Dann läuft alles ohne Gedächtnis weiter.
const lies = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const merke = (key, wert) => { try { localStorage.setItem(key, JSON.stringify(wert)); } catch {} };
// Eine frühere Fassung hat hier einen Schlüssel gespeichert, den es nicht mehr gibt. Reste werden bei jedem Aufruf gelöscht.
try { localStorage.removeItem("bierpong-admin"); } catch {}

// ---------- Lobby: Jede Runde spielt in ihrer eigenen, mit eigenen Kanälen. Der Code bleibt auf dem Handy, bis man sie verlässt. ----------
const frage = new URLSearchParams(location.search);
// Was zu einer Lobby gehört und beim Wechsel nicht mitkommen darf
const LOBBY_DATEN = ["bierpong-runde", "bierpong-wetten", "bierpong-wetten-neu", "bierpong-treffer", "bierpong-kessel", "bierpong-teams", "bierpong-turnier", "bierpong-turnier-stand", "bierpong-turnier-neu", "bierpong-spiel"];
let lobby = gueltigeLobby(lies("bierpong-lobby"));
function lobbySetzen(code) {
  if (code === lobby) return;
  try { LOBBY_DATEN.forEach(key => localStorage.removeItem(key)); } catch {}
  merke("bierpong-lobby", lobby = code);
}
// Eine neue Lobby aufmachen: Wer das tut, leitet sie und sieht nach dem Laden den Code zum Weitergeben.
function lobbyAufmachen() {
  try { sessionStorage.setItem("bierpong-einladen", "1"); } catch {}
  const code = neueLobby(() => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
  merke("bierpong-leiter", code);
  lobbySetzen(code);
}
// Ein fremder Link oder Sticker darf Teams und Wettkonten dieser Lobby nicht ungefragt löschen.
const lobbyAnnehmen = code => !lobby || code === lobby || confirm(`In die Lobby ${code} wechseln? Teams, Turnier und Wetten der jetzigen Lobby sind dann auf diesem Handy weg.`);
// Ein Link mit ?l=… tritt bei: der Code zum Weitergeben, „Mitspielen“ und der Spielleiter-Sticker. Becher-Sticker nicht (lobbyAusCode). Danach verschwindet er aus der Adresse.
if (frage.has("l")) {
  const neu = lobbyAusCode(location.href);
  if (neu && lobbyAnnehmen(neu)) {
    lobbySetzen(neu);
    if (frage.get("p") === "spielleiter") merke("bierpong-leiter", neu); // der Spielleiter-Sticker
  }
  frage.delete("l");
  history.replaceState(history.state, "", location.pathname + (frage.toString() && "?" + frage) + location.hash);
}
// Spielleiter ist, wer die Lobby aufgemacht oder den Spielleiter-Sticker gescannt hat. Nur er stellt Teams, Turnier und Härtegrad ein.
// shortcut: Die Rolle steht nur auf dem Handy und blendet den anderen die Knöpfe aus, der Dienst prüft sie nicht. Reicht das nicht mehr, braucht es signierte Nachrichten.
const leiter = !!lobby && lies("bierpong-leiter") === lobby;
document.documentElement.classList.toggle("leiter", leiter);
// Runde und Tisch liegen beim eigenen Nachrichtendienst (ntfy). Wer den Lobby-Code kennt, kennt auch die Kanäle.
const kanal = art => `https://vm2317.ipp-vps.net/bierpong-${art}-${lobby}`;
const ladeSkript = src => new Promise((geladen, fehler) => {
  const skript = el("script", { src });
  skript.onload = geladen;
  skript.onerror = fehler;
  document.head.append(skript);
});
const zeige = id => document.querySelectorAll("main").forEach(m => m.hidden = m.id !== id);
const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
const brummen = ms => { try { navigator.vibrate?.(ms); } catch {} };
// Umbauen mit sichtbarem Übergang: Was vorher und nachher denselben Namen trägt, wandert an seinen neuen Platz.
const sanft = aendern => {
  if (!document.startViewTransition || ruhig) return aendern();
  document.startViewTransition(aendern).ready.catch(() => {}); // lässt der Browser den Übergang aus, ist die Seite trotzdem aktuell
};
// Namen und Turnierknöpfe haben eigene Übergänge fürs Auslosen und Weiterkommen. Beim Seitenwechsel würden sie damit
// einzeln ein- und ausblenden und flackern: Solange gehören sie zur Seite (html.wechsel in stil.css).
const alsSeite = e => {
  if (!e.viewTransition) return;
  document.documentElement.classList.add("wechsel");
  e.viewTransition.finished.catch(() => {}).then(() => document.documentElement.classList.remove("wechsel"));
};
addEventListener("pagereveal", alsSeite);
// Der Wechsel über die Leiste ist wie in einer App sofort da, ohne Überblenden.
let ueberLeiste = false;
document.querySelector(".leiste").addEventListener("click", e => { ueberLeiste = !!e.target.closest("a"); });
addEventListener("pageshow", () => { ueberLeiste = false; }); // zurück aus dem Seitenspeicher des Browsers
addEventListener("pageswap", e => { if (ueberLeiste) e.viewTransition?.skipTransition(); else alsSeite(e); });

// ---------- Ton: ein kurzes „Pock“ wie von einem Tischtennisball ----------
let ton; // entsteht erst bei der ersten Berührung des Balls, vorher erlaubt der Browser keinen Ton
function pock(hoehe = 1, laut = .2) {
  if (!ton) return;
  try {
    const schwingung = ton.createOscillator(), pegel = ton.createGain(), jetzt = ton.currentTime;
    schwingung.type = "triangle";
    schwingung.frequency.setValueAtTime(1100 * hoehe, jetzt);
    schwingung.frequency.exponentialRampToValueAtTime(380 * hoehe, jetzt + .05);
    pegel.gain.setValueAtTime(laut, jetzt);
    pegel.gain.exponentialRampToValueAtTime(.001, jetzt + .07);
    schwingung.connect(pegel).connect(ton.destination);
    schwingung.start(jetzt);
    schwingung.stop(jetzt + .08);
  } catch {}
}

// ---------- Ballregen zum Feiern ----------
function ballregen() {
  if (ruhig) return;
  const leinwand = el("canvas", { class: "ballregen", "aria-hidden": "true" }), bild = leinwand.getContext("2d");
  document.body.append(leinwand);
  const dpr = Math.min(devicePixelRatio, 2), breite = leinwand.width = innerWidth * dpr, hoehe = leinwand.height = innerHeight * dpr;
  const farben = ["#ff8c1a", "#ffffff", "#f5b800", "#d42b36", "#7a4bd6", "#1f4fd8"];
  const baelle = Array.from({ length: 90 }, (_, i) => ({
    x: breite / 2, y: hoehe * .4,
    vx: (Math.random() - .5) * 26 * dpr, vy: (-6 - Math.random() * 20) * dpr,
    r: (5 + Math.random() * 7) * dpr, farbe: farben[i % farben.length],
  }));
  const dauer = 210;
  let bilder = 0;
  (function malen() {
    bild.clearRect(0, 0, breite, hoehe);
    for (const b of baelle) {
      b.vy += .55 * dpr;
      b.vx *= .992;
      b.x += b.vx;
      b.y += b.vy;
      if (b.y > hoehe - b.r && b.vy > 0) { b.y = hoehe - b.r; b.vy *= -.55; } // springt am unteren Rand
      bild.fillStyle = b.farbe;
      bild.beginPath();
      bild.arc(b.x, b.y, b.r, 0, 7);
      bild.fill();
    }
    leinwand.style.opacity = Math.min(1, (dauer - bilder) / 30);
    ++bilder < dauer ? requestAnimationFrame(malen) : leinwand.remove();
  })();
}

// ---------- Runde: Der Spielleiter stellt den Härtegrad für alle Handys ein ----------
// Der Stand liegt als Nachricht auf dem Kanal der Lobby und verfällt dort nach 12 Stunden: Dann ist die Runde vorbei.
// Es gibt bewusst keinen Schlüssel: Die Seite zeigt die Knöpfe nur dem Spielleiter.
let runde = gueltigeRunde(lies("bierpong-runde"), Date.now());
async function holeRunde() {
  if (!lobby) return; // ohne Lobby gilt normal
  try {
    const antwort = await fetch(kanal("runde") + "/json?poll=1&since=all", { cache: "no-store", signal: AbortSignal.timeout?.(4000) });
    if (!antwort.ok) return; // Dienst gestört: es bleibt beim bekannten Stand
    // Hat der Dienst nichts Neueres (er hinkt manchmal Sekunden hinterher), bleibt der bekannte Stand, bis er abläuft.
    merke("bierpong-runde", runde = gueltigeRunde(neuereRunde(runde, rundeAusAntwort(await antwort.text(), Date.now())), Date.now()));
  } catch {} // kein Netz: es bleibt beim bekannten Stand
}

// ---------- Scanner: liest den Code eines Bechers mit der Kamera, ohne die Seite zu verlassen ----------
// Liefert eine Funktion, die im Kamerabild nach einem QR-Code sucht.
async function qrLeser() {
  try {
    // Android und Chrome bringen einen Leser mit.
    if ((await window.BarcodeDetector?.getSupportedFormats())?.includes("qr_code")) {
      const eingebaut = new BarcodeDetector({ formats: ["qr_code"] });
      return async video => (await eingebaut.detect(video))[0]?.rawValue;
    }
  } catch {}
  // iPhones nicht: Dort liest die Bibliothek jsQR das Bild aus. Sie wird erst jetzt geladen.
  if (!window.jsQR) await ladeSkript("fremd/jsqr.js");
  const leinwand = document.createElement("canvas"), bild = leinwand.getContext("2d", { willReadFrequently: true });
  return video => {
    const faktor = Math.min(1, 640 / Math.min(video.videoWidth, video.videoHeight)); // kleineres Bild, schnelleres Lesen
    leinwand.width = video.videoWidth * faktor;
    leinwand.height = video.videoHeight * faktor;
    bild.drawImage(video, 0, 0, leinwand.width, leinwand.height);
    const { data, width, height } = bild.getImageData(0, 0, leinwand.width, leinwand.height);
    return jsQR(data, width, height, { inversionAttempts: "dontInvert" })?.data;
  };
}
// Ein gescannter Becher ist ein Treffer. Die Kartenseite meldet ihn auf dem Kanal, und das Wettbüro rechnet damit von selbst ab.
const gescanntMerken = () => { try { sessionStorage.setItem("bierpong-scan", "1"); } catch {} };
function trefferMelden(seite, sorte) {
  let gescannt = false;
  try { gescannt = sessionStorage.getItem("bierpong-scan") === "1"; sessionStorage.removeItem("bierpong-scan"); } catch {}
  // Es zählt: von außen geöffnet (Kamera-App) oder aus dem Scanner der Seite. Es zählt nicht: neu geladen, Zurück-Taste.
  const frisch = (performance.getEntriesByType?.("navigation")[0]?.type ?? "navigate") === "navigate";
  if (frisch && (gescannt || !document.referrer.startsWith(new URL("./", location.href).href))) tischSenden({ art: "treffer", z: Date.now(), k: sorte, ...(seite && { s: seite }) }).catch(() => {}); // ohne Netz gibt es die Karte trotzdem
}
// nurLobby: vor dem Beitreten. Dann zählt nur der Lobby-Code, und es wird keine Karte gezogen.
async function scannerOeffnen(nurLobby = false) {
  const dialog = $("scanner"), video = $("sc-video"), status = $("sc-status");
  if (dialog.open) return;
  let strom = null;
  $("sc-titel").textContent = nurLobby ? "Lobby-Code scannen" : "Becher scannen";
  status.textContent = nurLobby ? "Lobby-Code in den Rahmen halten." : "Becher-Code in den Rahmen halten.";
  dialog.showModal();
  dialog.addEventListener("close", () => {
    strom?.getTracks().forEach(spur => spur.stop()); // Kamera wieder freigeben
    video.srcObject = null;
  }, { once: true });
  try {
    const kamera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    if (!dialog.open) return kamera.getTracks().forEach(spur => spur.stop()); // inzwischen abgebrochen
    video.srcObject = strom = kamera;
    await video.play();
    const lesen = await qrLeser();
    while (dialog.open) {
      let text = null;
      try { text = await lesen(video); } catch {} // ein Bild ohne Ergebnis ist kein Fehler
      const k = !nurLobby && text && kategorieAusCode(text, KATEGORIEN), l = text ? lobbyAusCode(text) : "";
      if (k || l) {
        brummen(25);
        dialog.close();
        const dabei = l && lobbyAnnehmen(l), chef = dabei && !!leiterAusCode(text);
        if (dabei) lobbySetzen(l); // Einladungen tragen die Lobby, Becher-Sticker nicht
        if (chef) merke("bierpong-leiter", l); // der Spielleiter-Sticker
        const s = seiteAusCode(text);
        if (k) { gescanntMerken(); location.href = "?k=" + k + (s && "&s=" + s); } // immer die eigene Seite, egal was im Code steht
        else if (chef) location.href = "?p=spielleiter";
        else location.reload(); // nur beigetreten: dieselbe Seite, jetzt in der Lobby
        return;
      }
      if (text) status.textContent = nurLobby ? "Das ist kein Lobby-Code." : "Das ist kein Becher-Code.";
      await new Promise(weiter => setTimeout(weiter, 120));
    }
  } catch {
    status.textContent = nurLobby ? "Die Kamera geht nicht. Erlaub den Zugriff oder tipp den Code ein." : "Die Kamera geht nicht. Erlaub den Zugriff oder scann den Becher mit der Kamera-App.";
  }
}

// ---------- Der Tisch: Anmeldungen, Teams und Turnierplan für alle Handys ----------
// Sie liegen als Nachrichten auf dem zweiten Kanal der Lobby. Jeder in der Lobby kann dort schreiben: logik.js prüft alles.
async function tischSenden(inhalt) {
  if (!lobby) throw new Error("keine Lobby");
  const body = JSON.stringify(inhalt);
  if (new Blob([body]).size > 4000) throw new Error("zu lang"); // Längeres nimmt der Dienst nicht als Text an
  const antwort = await fetch(kanal("tisch"), { method: "POST", body, signal: AbortSignal.timeout?.(8000) });
  if (!antwort.ok) throw new Error(antwort.status);
  const nachricht = await antwort.json().catch(() => null);
  return nachricht && typeof nachricht.id === "string" ? nachricht : { id: "eigen" + inhalt.z, time: Math.floor(inhalt.z / 1000), event: "message", message: body };
}
// Der Spielleiter hat abgerechnet (zeit in ms): Dieses Handy leert seine Konten, einmal pro Meldung. Die Namen bleiben, und das Buch auch: Daraus entsteht die Abrechnung.
function wettenLeeren(zeit) {
  if (!(zeit > (Number(lies("bierpong-wetten-neu")) || 0))) return false;
  merke("bierpong-wetten-neu", zeit);
  merke("bierpong-wetten", gueltigeKonten(lies("bierpong-wetten"), Date.now()).map(k => ({ ...neuesKonto(k.name, Date.now()), buch: k.buch, sieger: k.sieger, gemeldet: k.gemeldet })));
  return true;
}
// Ruft aufnehmen(nachrichten) mit allem auf, was auf dem Kanal liegt und neu dazukommt. Gibt die Funktion zum Nachlesen zurück.
// Alles, was auf dem Tisch-Kanal liegt, einmal lesen. Ohne Netz: null, es bleibt beim bekannten Stand.
async function tischLesen() {
  try {
    const antwort = await fetch(kanal("tisch") + "/json?poll=1&since=all", { cache: "no-store", signal: AbortSignal.timeout?.(6000) });
    if (antwort.ok) return (await antwort.text()).split("\n").map(zeile => { try { return JSON.parse(zeile); } catch { return null; } }).filter(Boolean);
  } catch {}
  return null;
}
function tischHoeren(aufnehmen) {
  const lesen = async () => { const nachrichten = await tischLesen(); if (nachrichten) aufnehmen(nachrichten, true); }; // true: Das ist alles, was auf dem Kanal liegt
  // Eine stehende Verbindung statt ständigem Nachfragen: Neues kommt so in unter einer Sekunde an.
  let quelle, puffer = [], uhr;
  const verbinden = () => {
    if (!window.EventSource || (quelle && quelle.readyState !== EventSource.CLOSED)) return;
    quelle = new EventSource(kanal("tisch") + "/sse?since=all");
    quelle.onmessage = e => {
      try { puffer.push(JSON.parse(e.data)); } catch { return; }
      uhr ??= setTimeout(() => { uhr = undefined; aufnehmen(puffer.splice(0)); }, 50); // beim Verbinden kommt alles Bisherige auf einmal: gesammelt weitergeben
    };
    // Kurze Aussetzer überbrückt der Browser selbst. Lehnt der Dienst ab, gibt er auf: dann in Ruhe noch einmal versuchen.
    quelle.onerror = () => quelle.readyState === EventSource.CLOSED && setTimeout(verbinden, 15000);
  };
  verbinden();
  if (!quelle) lesen();
  setTimeout(lesen, 6000); // Frisches zeigt der Dienst neuen Verbindungen erst Sekunden später (gemessen): einmal nachlesen schließt die Lücke
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { verbinden(); lesen(); } });
  return lesen;
}

// ---------- Welche Seite? ----------
const k = frage.get("k"), seite = frage.get("p");
// Der Wert aus der Adresse zählt nur, wenn es die Kategorie wirklich gibt.
// Eine Karte gibt es immer, auch ohne Lobby: Wer getroffen wurde, soll nicht erst beitreten müssen.
if (k && Object.hasOwn(KATEGORIEN, k) && KATEGORIEN[k].karten.length) karteStarten(k);
else if (seite === "david") davidStarten();
else if (!lobby) lobbyStarten();
else if (seite === "turnier") turnierStarten();
else if (seite === "teams") teamsStarten();
else if (seite === "wetten") wettenStarten();
else if (seite === "spielleiter" && leiter) spielleiterStarten();
else startStarten();
// Wer gerade eine Lobby aufgemacht hat, sieht gleich den Code zum Weitergeben
try { if (lobby && sessionStorage.getItem("bierpong-einladen")) { sessionStorage.removeItem("bierpong-einladen"); einladen(); } } catch {}

// ---------- Lobby: beitreten oder eine neue aufmachen ----------
function lobbyStarten() {
  const beitreten = code => { lobbySetzen(code); location.reload(); }; // dieselbe Adresse noch einmal, jetzt mit Lobby
  $("lo-scan").onclick = () => scannerOeffnen(true);
  // Sechs Becher zeigen, was im unsichtbaren Feld steht. Der nächste freie ist markiert.
  const becher = [...document.querySelectorAll("#lo-form .code span")];
  const fuellen = () => {
    const zeichen = [...$("lo-code").value.trim()];
    becher.forEach((b, i) => { b.textContent = zeichen[i] ?? ""; b.classList.toggle("dran", i === Math.min(zeichen.length, becher.length - 1)); });
  };
  $("lo-code").oninput = () => { $("lo-fehler").textContent = ""; fuellen(); };
  fuellen();
  $("lo-form").onsubmit = e => {
    e.preventDefault();
    const code = gueltigeLobby($("lo-code").value);
    $("lo-fehler").textContent = code ? "" : "Den Code gibt es so nicht. Er hat sechs Zeichen.";
    if (code) beitreten(code);
  };
  $("lo-neu").onclick = () => { lobbyAufmachen(); location.reload(); }; // dieselbe Adresse noch einmal, jetzt mit Lobby
  document.title = "Lobby – Davids Bierpong";
  zeige("lobby");
}
// Ein Link in diese Lobby als QR-Code. Mit vor = "p=spielleiter&" ist es der Spielleiter-Code (leiterAusCode in logik.js).
async function lobbyQr(ziel, vor, ersatz) {
  ziel.replaceChildren();
  try {
    if (!window.qrcode) await ladeSkript("fremd/qrcode.js");
    ziel.innerHTML = qrBild(new URL(`?${vor}l=${lobby}`, location.href).href, qrcode, "M"); // nur Zeichen aus der eigenen Rechnung, kein fremder Text
  } catch {
    ziel.textContent = ersatz;
  }
}
// Der Code zum Weitergeben: als QR-Code für die Kamera und in Buchstaben zum Abtippen
function einladen() {
  $("e-code").replaceChildren(...[...lobby].map(zeichen => el("span", {}, zeichen)));
  $("e-code").ariaLabel = [...lobby].join(" "); // einzeln, damit Vorleseprogramme buchstabieren
  $("einladen").showModal();
  lobbyQr($("e-qr"), "", "Der QR-Code geht gerade nicht. Der Code reicht auch.");
}
$("e-raus").onclick = () => {
  if (!confirm("Lobby verlassen? Teams, Turnier und Wetten dieser Lobby sind dann auf diesem Handy weg.")) return;
  lobbySetzen("");
  location.href = "./";
};

// Die Schrift hat eine stufenlose Breite: jede Überschrift so breit stellen, dass ihr längstes Wort gerade in die Zeile passt.
function einpassen(titel) {
  titel.classList.remove("bricht");
  for (let weite = 125; weite >= 60; weite -= 5) {
    titel.style.setProperty("--weite", weite + "%");
    if (titel.scrollWidth <= titel.clientWidth) return;
  }
  titel.classList.add("bricht");
}
const alleEinpassen = () => document.querySelectorAll("main:not([hidden]) h1").forEach(einpassen);
alleEinpassen();
document.fonts?.ready.then(alleEinpassen); // mit der geladenen Schrift stimmen die Maße erst wirklich
addEventListener("resize", alleEinpassen);

// Offline spielbar: der Service Worker hält alle Dateien auf dem Handy vor.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

// ---------- Leiste: auf jeder Seite dieselbe ----------
$("scan").onclick = $("k-scan").onclick = () => scannerOeffnen(); // unter der Karte derselbe Scanner wie in der Leiste
{
  const reiter = ["teams", "turnier", "wetten"].includes(seite) ? "?p=" + seite : (seite === "spielleiter" && leiter) || seite === "david" ? null : "./";
  document.querySelector(`.leiste a[href="${reiter}"]`)?.setAttribute("aria-current", "page");
}

// ---------- Als App auf den Home-Bildschirm ----------
{
  const knopf = $("installieren");
  let angebot; // Android und Chrome melden, wenn die Seite installierbar ist
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); angebot = e; knopf.hidden = false; });
  addEventListener("appinstalled", () => knopf.hidden = true);
  // iPhones haben dafür keinen Dialog, nur den Weg über „Teilen“.
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone) knopf.hidden = false;
  knopf.onclick = () => {
    if (!angebot) return $("installieren-tipp").textContent = "In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“.";
    angebot.prompt(); angebot = null; knopf.hidden = true;
  };
}

// ---------- Startseite ----------
function startStarten() {
  const proSeite = k => AUFBAU.join("").split(k).length - 1;
  let aufbau = gueltigerAufbau(lies("bierpong-aufbau"), AUFBAU) ?? AUFBAU; // zuletzt gemischt, sonst wie in karten.js
  $("rack").append(...aufbau.map(reihe => el("div", { class: "reihe" }, ...[...reihe].map(k =>
    el("span", { class: "becher " + k, role: "img", "aria-label": KATEGORIEN[k].name },
      el("span", { "aria-hidden": "true" }, KATEGORIEN[k].symbol))))));
  $("r-seiten").textContent = `${SEITEN.a}-Becher auf die eine Tischseite, ${SEITEN.b}-Becher auf die andere, Sticker zum Gegner.`;
  $("legende").append(...Object.entries(KATEGORIEN).map(([k, sorte]) =>
    el("li", { class: k }, el("i", { class: "becher" }), el("span", {}, el("strong", {}, `${sorte.symbol} ${sorte.name}`), `${proSeite(k)} Becher pro Seite. ${sorte.kurz}.`))));

  // Die Becher zeigen nur, wie aufgebaut wird. Eine Karte gibt es allein über einen Sticker.
  const becherListe = [...document.querySelectorAll("#rack .becher")];
  // Mischen würfelt neu, welche Sorte wo steht, und merkt es sich auf dem Handy. Der Königsbecher bleibt an seinem Platz.
  $("e-auf").onclick = einladen;
  $("mischen").onclick = () => {
    const vorher = aufbau.join();
    do aufbau = mischeAufbau(AUFBAU); while (aufbau.join() === vorher);
    merke("bierpong-aufbau", aufbau);
    [...aufbau.join("")].forEach((k, i) => {
      const b = becherListe[i];
      b.className = "becher " + k;
      b.setAttribute("aria-label", KATEGORIEN[k].name);
      b.firstChild.textContent = KATEGORIEN[k].symbol;
      void b.offsetWidth; // damit die Becher auch beim nächsten Tipp wieder hüpfen
      b.classList.add("gemischt");
    });
    brummen(25);
  };

  // --- Der Ball zum Schnippen
  const feld = $("feld"), ball = $("ball"), schatten = $("schatten");
  const R = ball.offsetWidth / 2;
  const startPunkt = () => ({ x: feld.clientWidth / 2, y: feld.clientHeight - R - 26, z: 0, vx: 0, vy: 0, vz: 0 });
  let b = startPunkt(), flug = null, spur = null, aufsetzer = 0, letzte = 0, becher = [];

  function zeichnen() {
    const hoch = Math.max(b.z, 0);
    // Höhe wird als Größe und als Versatz zum Schatten gezeigt
    ball.style.transform = `translate(${b.x - R}px, ${b.y - R - hoch * .35}px) scale(${1 + hoch / 240})`;
    schatten.style.transform = `translate(${b.x - R + hoch * .1}px, ${b.y - R + 3 + hoch * .12}px) scale(${1 + hoch / 420})`;
    schatten.style.opacity = Math.max(.15, .6 - hoch / 400);
  }
  function fliegen() {
    aufsetzer = 0;
    letzte = performance.now();
    flug = requestAnimationFrame(schleife);
  }
  function schleife(jetzt) {
    if (!flug) return;
    const dt = Math.min(jetzt - letzte, 32);
    letzte = jetzt;
    b = ballSchritt(b, dt);
    if (b.z <= 0 && b.vz < 0) {
      const wo = landung(b, becher);
      if (wo.typ === "treffer") return treffer(wo.becher);
      b = abprall(b, wo);
      pock(wo.typ === "rand" ? 1.3 : 1, Math.min(.25, b.vz * .5));
      if (++aufsetzer > 4 || b.vz < .12) return ausrollen();
    }
    if (b.x < -80 || b.x > feld.clientWidth + 80 || b.y < -160 || b.y > feld.clientHeight + 80) return zurueck();
    zeichnen();
    flug = requestAnimationFrame(schleife);
  }
  function ausrollen() {
    flug = null;
    b = { ...b, z: 0 };
    zeichnen();
    setTimeout(() => { if (!flug && !spur) zurueck(); }, 500);
  }
  function zurueck() {
    flug = null;
    ball.style.transition = schatten.style.transition = "transform .45s cubic-bezier(.3, 1.2, .5, 1), opacity .3s";
    ball.style.opacity = "";
    b = startPunkt();
    zeichnen();
    setTimeout(() => ball.style.transition = schatten.style.transition = "", 460);
  }
  function treffer(c) {
    flug = null;
    ball.style.transition = "transform .16s ease-in, opacity .2s .35s";
    ball.style.transform = `translate(${c.x - R}px, ${c.y - R}px) scale(.72)`;
    ball.style.opacity = 0;
    schatten.style.opacity = 0;
    c.el.classList.add("getroffen");
    pock(.55, .3);
    brummen(25);
    setTimeout(() => { c.el.classList.remove("getroffen"); if (!flug && !spur) zurueck(); }, 700);
  }

  const punkt = e => { const f = feld.getBoundingClientRect(); return { x: e.clientX - f.left, y: e.clientY - f.top, t: e.timeStamp }; };
  ball.addEventListener("pointerdown", e => {
    if (flug) return;
    e.preventDefault();
    try { ball.setPointerCapture(e.pointerId); } catch {} // ohne Fang geht es auch, nur darf der Finger den Ball dann nicht verlieren
    try { ton ??= new (window.AudioContext ?? window.webkitAudioContext)(); ton.resume(); } catch {}
    feld.classList.add("gespielt");
    ball.style.transition = schatten.style.transition = "";
    ball.style.opacity = ""; // falls er noch im Becher steckt
    spur = [punkt(e)];
  });
  ball.addEventListener("pointermove", e => {
    if (!spur) return;
    const p = punkt(e);
    spur.push(p);
    if (spur.length > 8) spur.shift();
    // Der Ball bleibt beim Ziehen auf der eigenen Seite der Mittellinie.
    b.x = Math.min(Math.max(p.x, R), feld.clientWidth - R);
    b.y = Math.min(Math.max(p.y, $("linie").offsetTop + R + 6), feld.clientHeight - R);
    zeichnen();
  });
  const loslassen = e => {
    if (!spur) return;
    const ende = punkt(e), anfang = spur.find(p => ende.t - p.t <= 90) ?? spur.at(-1);
    spur = null;
    const dt = Math.max(ende.t - anfang.t, 1), vx = (ende.x - anfang.x) / dt, vy = (ende.y - anfang.y) / dt;
    if (e.type === "pointercancel" || Math.hypot(vx, vy) < .2) return zurueck(); // kein Wurf, nur abgelegt
    const f = feld.getBoundingClientRect();
    becher = becherListe.map((el, index) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height / 2, r: r.width / 2, el, index };
    });
    b = abwurf(b.x, b.y, vx, vy);
    fliegen();
  };
  ball.addEventListener("pointerup", loslassen);
  ball.addEventListener("pointercancel", loslassen);

  addEventListener("resize", () => { if (!flug && !spur) { b = startPunkt(); zeichnen(); } });
  // Zurück über die Browsertaste: Die Seite kommt unverändert aus dem Speicher, also Ball und Becher zurücksetzen.
  addEventListener("pageshow", e => {
    if (!e.persisted) return;
    becherListe.forEach(b => b.classList.remove("getroffen"));
    zurueck();
  });

  // Zur Begrüßung fällt der Ball einmal auf die Platte.
  if (!ruhig) { b.z = 280; fliegen(); }
  zeichnen();
}

// ---------- Kartenseite ----------
function zeigeKarte(titel, text) {
  $("k-titel").textContent = titel;
  $("k-text").textContent = text;
  einpassen($("k-titel"));
}
function karteStarten(k) {
  const sorte = KATEGORIEN[k], key = "bierpong-gesehen-" + k, karte = $("k-karte");
  let gesehen = lies(key), unterwegs = false, aktuell;
  document.body.className = k;
  document.title = sorte.name + " – Davids Bierpong";
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--farbe").trim();
  $("k-symbol").textContent = $("k-symbol2").textContent = sorte.symbol;
  $("k-sorte").textContent = sorte.name;
  const preis = () => kartenText("{3}", runde.stufe); // Überspringen kostet Schlücke, je nach Härtegrad
  // Der Sticker kennt die Tischseite des Bechers, der Turnierplan das laufende Spiel: So wird aus „der Werfer“ ein Name aus dem anderen Team.
  // Bleibt für die ganze Seite derselbe, auch nach „Überspringen“: Es war ein Wurf.
  const seite = gueltigeSeite(frage.get("s"));
  let spiel = lies("bierpong-spiel"), werfer = werferName(spiel, seite);
  const malen = () => {
    zeigeKarte(aktuell[0], mitWerfer(kartenText(aktuell[1], runde.stufe), werfer));
    $("k-stufe").textContent = runde.stufe === "normal" ? "" : STUFEN[runde.stufe].name;
    $("k-neu").replaceChildren("Überspringen ", el("small", {}, `kostet ${preis()}`));
  };
  const neueKarte = () => {
    const zug = zieheKarte(sorte.karten.length, Array.isArray(gesehen) ? gesehen : []);
    gesehen = zug.gesehen;
    merke(key, gesehen);
    aktuell = sorte.karten[zug.index];
    malen();
    // Hat der Spielleiter inzwischen umgestellt, ändern sich die Zahlen auf der offenen Karte.
    const vorher = runde.stufe;
    holeRunde().then(() => runde.stufe !== vorher && malen());
  };
  const wechseln = hinweis => {
    if (unterwegs) return;
    brummen(10);
    const ueberspringen = () => { neueKarte(); $("k-hinweis").textContent = hinweis; };
    if (!document.startViewTransition || ruhig) {
      ueberspringen();
      karte.classList.remove("neu");
      void karte.offsetWidth; // Animation neu starten
      if (!ruhig) karte.classList.add("neu");
      return;
    }
    // Die alte Karte fliegt weg, die neue kommt vom Stapel.
    unterwegs = true;
    document.documentElement.classList.add("zieht");
    const wechsel = document.startViewTransition(ueberspringen);
    wechsel.ready.catch(() => {}); // der Browser darf den Übergang auslassen (etwa beim Drehen des Handys), die Karte wechselt trotzdem
    wechsel.finished.finally(() => {
      unterwegs = false;
      document.documentElement.classList.remove("zieht");
    });
  };
  $("k-neu").onclick = () => wechseln(`Übersprungen. Trink ${preis()}.`);
  zeige("karte"); // erst zeigen, dann einpassen: versteckt lässt sich nichts messen
  neueKarte();
  trefferMelden(seite, k);
  // Der Plan kann seit dem letzten Scan weitergegangen sein: einmal nachlesen und den Namen berichtigen
  if (lobby && seite) tischLesen().then(nachrichten => {
    if (!nachrichten) return;
    const neu = laufendesSpiel(turnierStand(nachrichten, Date.now())?.t);
    merke("bierpong-spiel", neu);
    if (JSON.stringify(neu?.teams) === JSON.stringify(spiel?.teams)) return;
    spiel = neu;
    werfer = werferName(spiel, seite);
    malen();
  });
}

// ---------- Turnierplan ----------
function rundenName(r, runden) { return ["Finale", "Halbfinale", "Viertelfinale"][runden - 1 - r] ?? "Runde " + (r + 1); }
// Jeder neue Plan bekommt eine Kennung. An ihr hängen die Siegerwetten im Wettbüro.
function neuerPlan(teams) { return { ...neuesTurnier(mischen(teams)), id: Date.now().toString(36) }; }
function turnierStarten() {
  const KEY = "bierpong-turnier", STEMPEL = "bierpong-turnier-stand";
  const marke = s => el("b", { class: "seite", "aria-hidden": "true" }, SEITEN[s][0]);
  $("t-seiten").replaceChildren(marke("a"), ` ${SEITEN.a}, `, marke("b"), ` ${SEITEN.b}: die Tischseite, wie auf den Stickern.`);
  let t = lies(KEY), gefeiert = null, bereit = false, staende = new Map(), standBild = "[]";
  const bekannt = new Map();
  // Der Plan gilt für alle Handys: Jede Änderung geht als ganzer Plan auf den Kanal, und überall zählt der neueste.
  // Der Stempel (Zeit des Dienstes, Zähler dieses Handys) sagt, wie neu der Plan hier ist.
  const alt = lies(STEMPEL), eigene = new Set();
  let stempel = { zeit: Number.isFinite(alt?.zeit) ? alt.zeit : 0, z: Number.isFinite(alt?.z) ? alt.z : 0 };
  async function teilen() {
    const z = Date.now();
    eigene.add(z);
    merke(STEMPEL, stempel = { zeit: Math.floor(z / 1000), z });
    $("t-status").textContent = "";
    try {
      const { time } = await tischSenden({ art: "turnier", t, z });
      if (stempel.z === z && Number.isFinite(time)) merke(STEMPEL, stempel = { zeit: time, z });
    } catch {
      if (stempel.z === z) $("t-status").textContent = "Kein Netz. Das steht gerade nur auf diesem Handy.";
    }
  }
  // Jede Runde ist eine Spalte. Ein Spiel steht mittig vor den beiden Spielen, aus denen seine Teams kommen.
  function baumBauen() {
    const runden = rundenAnzahl(t);
    if (!Number.isInteger(runden) || runden < 1) throw new Error("Speicherstand ungültig");
    const nummer = new Map(t.runde1.flat().filter(name => name !== null).map((name, i) => [name, i]));
    const vorderster = new Map(); // das Feld jedes Teams in seiner bisher höchsten Runde
    const dran = laufendesSpiel(t); // sein oberes Team steht auf Tischseite A, das untere auf B
    const baum = [];
    for (let r = 0; r < runden; r++) {
      const kopf = el("h2", {}, rundenName(r, runden));
      kopf.style.gridColumn = r + 1;
      baum.push(kopf);
      for (let m = 0; m < t.runde1.length >> r; m++) {
        const [a, b] = paarung(t, r, m), gewinner = sieger(t, r, m);
        if (r === 0 && b === null) continue; // Freilos: kein Spiel, das Team steht gleich in der nächsten Runde
        const tore = t.id ? staende.get(`${t.id}|${r}-${m}`) : null; // Treffer aus gescannten Bechern, sobald es welche gibt
        const feld = (name, i) => {
          const platz = `${r}-${m}-${i}`, gewonnen = name !== null && name === gewinner;
          // Geloste Teams heißen „Name (wer drin ist)“: der Name groß, die Mitglieder klein darunter
          const [titel, mitglieder] = name === null ? ["noch offen", ""] : teamTeile(name);
          const laeuft = dran && dran.r === r && dran.m === m;
          const inhalt = [...(tore ? [el("b", { class: "tore", "aria-hidden": "true" }, String(tore[i]))] : []), ...(laeuft ? [marke("ab"[i]), " "] : []), titel, ...(mitglieder ? [" ", el("span", {}, mitglieder)] : [])];
          const klasse = "team" + (name === null ? " offen" : "") + (tore ? " mit-toren" : "");
          let zelle;
          if (leiter) { // nur der Spielleiter tippt Sieger an, alle anderen sehen den Plan
            zelle = el("button", { type: "button", class: klasse, "data-platz": platz, "aria-pressed": gewonnen }, ...inhalt);
            zelle.disabled = a === null || b === null;
            zelle.onclick = () => {
              const neu = setzeSieger(t, r, m, name);
              if (neu !== t) { t = neu; merke(KEY, t); teilen(); }
              sanft(() => malen(`[data-platz="${platz}"]`));
            };
          } else zelle = el("div", { class: klasse + (gewonnen ? " gewonnen" : ""), "data-platz": platz }, ...inhalt);
          if (name !== null) vorderster.set(name, zelle);
          return zelle;
        };
        const [oben, unten] = zufluss(t, r, m);
        const ast = el("div", { class: "ast" + (oben ? " von-oben" : "") + (unten ? " von-unten" : "") },
          el("div", { class: "spiel", role: "group", "aria-label": `${rundenName(r, runden)}: ${a ?? "noch offen"} gegen ${b ?? "noch offen"}${tore ? `, Stand ${tore[0]} zu ${tore[1]}` : ""}${gewinner ? ", gewonnen hat " + gewinner : ""}${dran && dran.r === r && dran.m === m ? `, läuft jetzt, das erste Team auf der Seite ${SEITEN.a}, das zweite auf der Seite ${SEITEN.b}` : ""}` }, feld(a, 0), feld(b, 1)));
        ast.style.gridColumn = r + 1;
        ast.style.gridRow = `${m * 2 ** r + 2} / span ${2 ** r}`; // Zeile 1 gehört den Überschriften
        baum.push(ast);
      }
    }
    // Gleicher Name vor und nach dem Klick: Der Browser lässt das Team sichtbar in die nächste Runde wandern.
    for (const [name, zelle] of vorderster) zelle.style.viewTransitionName = "team-" + nummer.get(name);
    return baum;
  }

  function malen(fokus) {
    let baum = null;
    try { baum = t && baumBauen(); } catch { t = null; merke(KEY, null); } // kaputter Speicherstand: von vorn
    $("t-form").hidden = $("t-leer").hidden = !!baum;
    $("t-plan").hidden = !baum;
    if (!baum) return;
    $("t-baum").dataset.runden = rundenAnzahl(t); // die Schrift richtet sich danach, wie viele Spalten es sind
    $("t-baum").replaceChildren(...baum);
    const gesamt = sieger(t, rundenAnzahl(t) - 1, 0);
    $("t-sieger").hidden = !gesamt;
    $("t-tipp").hidden = !!gesamt;
    $("t-seiten").hidden = !laufendesSpiel(t);
    $("t-sieger").textContent = gesamt ? `🏆 Turniersieger: ${gesamt}` : "";
    if (bereit && gesamt && gesamt !== gefeiert) { ballregen(); brummen([40, 60, 40]); }
    gefeiert = gesamt;
    if (fokus) document.querySelector(fokus)?.focus(); // die Knöpfe wurden neu gebaut, Fokus zurückholen
  }

  $("t-form").onsubmit = e => {
    e.preventDefault();
    const namen = $("t-teams").value.split("\n").map(name => name.trim()).filter(Boolean);
    const doppelt = namen.find((name, i) => namen.indexOf(name) !== i);
    const fehler = namen.length < 2 ? "Es braucht mindestens zwei Teams."
      : doppelt ? `„${doppelt}“ steht zweimal drin.`
      : !gueltigesTurnier(neuesTurnier(namen)) ? "Höchstens 64 Teams und 80 Zeichen pro Name." : "";
    $("t-fehler").textContent = fehler;
    if (fehler) return;
    t = neuerPlan(namen);
    merke(KEY, t);
    teilen();
    malen(".team:not(:disabled)");
  };
  $("t-neu").onclick = () => {
    if (!confirm("Turnierplan für alle löschen?")) return;
    t = null;
    merke(KEY, null);
    teilen();
    malen();
    $("t-teams").focus();
  };

  // Von der Teams-Seite übergeben: aus den Teams sofort einen Plan machen
  try {
    const uebergabe = JSON.parse(sessionStorage.getItem("bierpong-turnier-neu"));
    sessionStorage.removeItem("bierpong-turnier-neu");
    const neu = Array.isArray(uebergabe) && gueltigesTurnier(neuerPlan(uebergabe));
    if (neu && leiter) { t = neu; merke(KEY, t); teilen(); }
  } catch {}
  // Was andere Handys ändern, kommt über den Kanal: neuer als der Stand hier, dann gilt es
  tischHoeren(nachrichten => {
    // Der Spielstand kommt aus allen Nachrichten zusammen: den Scans mit Tischseite und dem Plan, wie er jeweils galt
    for (const n of nachrichten) if (n && typeof n.id === "string") bekannt.set(n.id, n);
    staende = spielstand([...bekannt.values()], Date.now()).stand;
    const bild = JSON.stringify([...staende]), neu = turnierStand(nachrichten, Date.now());
    const planNeu = neu && !eigene.has(neu.z) && !(neu.zeit === stempel.zeit && neu.z === stempel.z) && neuereRunde(stempel, neu) === neu;
    if (planNeu) {
      t = neu.t;
      merke(KEY, t);
      merke(STEMPEL, stempel = { zeit: neu.zeit, z: neu.z });
    }
    if (!planNeu && bild === standBild) return;
    standBild = bild;
    sanft(() => malen());
  });

  // Der Plan liegt oft offen auf dem Tisch: Bildschirm anlassen, solange die Seite sichtbar ist.
  const wachBleiben = () => navigator.wakeLock?.request("screen").catch(() => {});
  wachBleiben();
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && wachBleiben());

  document.title = "Turnierplan – Davids Bierpong";
  malen();
  bereit = true;
  zeige("turnier");
}

// ---------- Teams: Alle tragen sich ein, ein Handy lost für alle oder teilt von Hand ein ----------
function teamsStarten() {
  const KEY = "bierpong-teams", start = Date.now();
  const bekannt = new Map(); // alles, was dieses Handy vom Kanal kennt, nach Nachrichtennummer
  let stand = teamsStand([], 0), groesse = 2, beschaeftigt = false;
  let wahl = null; // Einteilen von Hand: die Teams in Arbeit, das letzte wird gerade gefüllt. Gilt erst mit „Fertig“ für alle.
  const merken = nachricht => nachricht && typeof nachricht.id === "string" && !bekannt.has(nachricht.id) && tischEreignis(nachricht, Date.now()) && !!bekannt.set(nachricht.id, nachricht);
  function aufnehmen(nachrichten) {
    if (!nachrichten.map(merken).some(Boolean)) return;
    // Für den nächsten Aufruf und für ohne Netz. Turnierpläne sind groß und gehören nicht hierher.
    merke(KEY, [...bekannt.values()].filter(n => !["turnier", "wette"].includes(tischEreignis(n, Date.now())?.art)).slice(-400));
    malen();
  }

  const groessen = [2, 3].map(g => {
    const knopf = el("button", { type: "button", class: "team" }, g + "er");
    knopf.onclick = () => { groesse = g; if (wahl && wahl.at(-1).length >= groesse) wahl.push([]); malen(); };
    return knopf;
  });
  $("m-groesse").append(...groessen);

  function chip(name) {
    if (!leiter) return el("li", { class: "nur-name" }, name); // nur der Spielleiter trägt aus
    const raus = el("button", { type: "button", "aria-label": name + " austragen" }, "×");
    raus.disabled = beschaeftigt;
    raus.onclick = async () => {
      if (confirm(`${name} aus der Liste nehmen?`) && await senden({ art: "raus", name })) $("m-titel").focus({ preventScroll: true });
    };
    const li = el("li", {}, name, raus);
    // Gleicher Name in der Liste und im Team: Beim Auslosen wandert jeder sichtbar in sein Team.
    li.style.viewTransitionName = "spieler-" + [...name.toLowerCase()].map(zeichen => zeichen.codePointAt(0).toString(36)).join("-");
    return li;
  }
  // Einteilen von Hand: Ein Tipp auf einen Namen steckt ihn ins offene Team, das × holt ihn zurück
  const nachTipp = () => { malen(); (document.querySelector("#m-liste button") ?? $("m-fertig")).focus({ preventScroll: true }); };
  function waehlbar(name) {
    const knopf = el("button", { type: "button", "aria-label": name + " ins Team" }, name, el("span", { "aria-hidden": "true" }, "+"));
    knopf.onclick = () => {
      wahl.at(-1).push(name);
      if (wahl.at(-1).length >= groesse) wahl.push([]); // voll: Der nächste Name fängt ein neues Team an
      nachTipp();
    };
    return el("li", { class: "waehlbar" }, knopf);
  }
  function gewaehlt(name) {
    const raus = el("button", { type: "button", "aria-label": name + " aus dem Team nehmen" }, "×");
    raus.onclick = () => { wahl = wahl.map(team => team.filter(n => n !== name)); nachTipp(); };
    return el("li", {}, name, raus);
  }
  function malen() {
    const vorher = JSON.stringify(stand.teams);
    stand = teamsStand([...bekannt.values()], Date.now());
    // Wer inzwischen ausgetragen wurde, fliegt aus der Auswahl. Leere Teams verschwinden, nur das offene am Ende bleibt.
    if (wahl) wahl = wahl.map(team => team.filter(name => stand.namen.includes(name))).filter((team, i, alle) => team.length || i === alle.length - 1);
    const zeichnen = () => {
      const { namen, teams, geaendert } = stand, imTeam = new Set((wahl ?? teams ?? []).flat().map(name => name.toLowerCase()));
      const rest = namen.filter(name => !imTeam.has(name.toLowerCase())), fertige = wahl?.filter(team => team.length) ?? [];
      $("m-titel").textContent = wahl ? "Teams einteilen" : teams ? "Aufstellung" : !namen.length ? "Noch niemand dabei" : namen.length === 1 ? "1 ist dabei" : namen.length + " sind dabei";
      $("m-teams").replaceChildren(...(wahl
        ? wahl.filter(team => team.length || rest.length).map((team, i) => el("section", { class: "mannschaft" }, el("h3", {}, "Team " + (i + 1)), el("ul", { class: "spieler" }, ...team.map(gewaehlt))))
        : (teams ?? []).map((team, i) => el("section", { class: "mannschaft" }, el("h3", {}, stand.teamnamen[i]), el("ul", { class: "spieler" }, ...team.map(chip))))));
      $("m-rest-titel").hidden = !(wahl ?? teams) || !rest.length;
      $("m-liste").replaceChildren(...rest.map(wahl ? waehlbar : chip));
      for (const id of ["m-los", "m-hand"]) $(id).hidden = !!wahl;
      for (const id of ["m-naechstes", "m-fertig", "m-abbrechen"]) $(id).hidden = !wahl;
      $("m-hand").disabled = namen.length < 2 || beschaeftigt;
      $("m-naechstes").disabled = !wahl?.at(-1).length;
      $("m-fertig").disabled = rest.length > 0 || fertige.length < 2 || beschaeftigt;
      groessen.forEach((knopf, i) => knopf.setAttribute("aria-pressed", i + 2 === groesse));
      $("m-hinweis").textContent = wahl ? (rest.length ? "Tipp die Namen an, die zusammen spielen." : fertige.length < 2 ? "Es braucht mindestens zwei Teams." : "")
        : teams && geaendert ? "Die Liste hat sich geändert."
        : namen.length < 2 ? "Es braucht mindestens zwei Namen."
        : teams ? "" : `${namen.length} Namen ergeben ${teamAnzahl(namen.length, groesse)} Teams.`;
      $("m-los").textContent = teams ? "Neu auslosen" : "Teams auslosen";
      $("m-los").className = teams ? "knopf leise" : "knopf"; // nach der Auslosung ist das Turnier der nächste Schritt
      $("m-los").disabled = namen.length < 2 || beschaeftigt;
      $("m-turnier").hidden = !teams || !!wahl;
      $("m-turnier").disabled = beschaeftigt;
      $("m-leeren").hidden = (!namen.length && !teams) || !!wahl;
      $("m-leeren").disabled = beschaeftigt;
    };
    // Nur die Auslosung bekommt den Übergang, und nicht schon beim Laden der Seite
    if (JSON.stringify(stand.teams) !== vorher && Date.now() - start > 1500) sanft(zeichnen); else zeichnen();
  }
  async function senden(inhalt, meldung = "m-status") {
    if (beschaeftigt) return false;
    beschaeftigt = true;
    malen();
    $("m-status").textContent = $("m-fehler").textContent = "";
    let geschafft = true;
    try {
      aufnehmen([await tischSenden({ ...inhalt, z: Date.now() })]); // gilt hier sofort, die anderen Handys bekommen es über den Kanal
    } catch {
      geschafft = false;
      $(meldung).textContent = "Hat nicht geklappt. Netz prüfen und noch mal versuchen.";
    }
    beschaeftigt = false;
    malen();
    return geschafft;
  }

  $("m-form").onsubmit = async e => {
    e.preventDefault();
    const name = gueltigerName($("m-name").value);
    const fehler = !name ? "Trag einen Namen ein."
      : stand.namen.some(n => n.toLowerCase() === name.toLowerCase()) ? `„${name}“ steht schon auf der Liste.`
      : stand.namen.length >= SPIELER_MAX ? `Die Liste ist voll, mehr als ${SPIELER_MAX} gehen nicht.` : "";
    $("m-fehler").textContent = fehler;
    if (!fehler && await senden({ art: "dabei", name }, "m-fehler")) $("m-name").value = "";
  };
  $("m-los").onclick = async () => {
    if (stand.teams && !confirm("Neu auslosen? Die jetzigen Teams sind dann weg.")) return;
    $("m-los").disabled = true;
    await lesen(); // erst nachsehen, ob sich gerade noch jemand eingetragen hat
    const teams = stand.namen.length < 2 ? [] : losen(stand.namen, groesse);
    // Jedes Team bekommt einen gewürfelten Namen aus karten.js. Er steht in der Nachricht, damit alle Handys denselben zeigen.
    if (!teams.length || !await senden({ art: "los", teams, namen: mischen(TEAMNAMEN).slice(0, teams.length) })) return malen();
    $("m-titel").focus({ preventScroll: true });
    $("m-titel").scrollIntoView({ block: "start", behavior: ruhig ? "auto" : "smooth" });
  };
  $("m-hand").onclick = () => { wahl = [[]]; nachTipp(); $("m-titel").scrollIntoView({ block: "start", behavior: ruhig ? "auto" : "smooth" }); };
  $("m-naechstes").onclick = () => { if (wahl.at(-1).length) wahl.push([]); nachTipp(); };
  $("m-abbrechen").onclick = () => { wahl = null; malen(); $("m-hand").focus({ preventScroll: true }); };
  $("m-fertig").onclick = async () => {
    const teams = wahl.filter(team => team.length), auswahl = wahl;
    wahl = null; // die Teams kommen gleich über den Kanal zurück, wie nach dem Auslosen
    if (!await senden({ art: "los", teams, namen: mischen(TEAMNAMEN).slice(0, teams.length) })) { wahl = auswahl; return malen(); }
    $("m-titel").focus({ preventScroll: true });
    $("m-titel").scrollIntoView({ block: "start", behavior: ruhig ? "auto" : "smooth" });
  };
  $("m-turnier").onclick = () => {
    if (!stand.teams) return;
    const laeuft = lies("bierpong-turnier") || turnierStand([...bekannt.values()], Date.now())?.t;
    if (laeuft && !confirm("Es gibt schon einen Turnierplan. Ersetzen?")) return;
    try {
      sessionStorage.setItem("bierpong-turnier-neu", JSON.stringify(stand.teams.map((team, i) => teamName(stand.teamnamen[i], team)))); // die Turnierseite macht daraus den Plan
      location.href = "?p=turnier";
    } catch {
      $("m-status").textContent = "Das geht in diesem Browserfenster nicht. Trag die Teams im Turnierplan von Hand ein.";
    }
  };
  $("m-leeren").onclick = () => confirm("Alle Namen und Teams für alle löschen?") && senden({ art: "leer" });

  const gespeichert = lies(KEY);
  if (Array.isArray(gespeichert)) gespeichert.forEach(merken);
  document.title = "Teams – Davids Bierpong";
  zeige("teams");
  malen();
  const lesen = tischHoeren(aufnehmen);
}

// ---------- Wettbüro: Zuschauer wetten, ob ein Becher fällt, und setzen auf den Sieger ----------
function wettenStarten() {
  const KEY = "bierpong-wetten", TREFFER = "bierpong-treffer";
  const bekannt = new Map(), auswahl = {}, gefeiert = new Set(); // Nachrichten vom Kanal, angetipptes Team pro Spiel, schon bejubelte Gewinne
  // Konten und Wetten liegen nur auf diesem Handy. Mehrere Namen, damit ein Handy für alle reicht.
  let konten = gueltigeKonten(lies(KEY), Date.now()), einsatz = 2, beschaeftigt = false, bild = "";
  // Ein Name gilt für alle Wetten und das Casino. Von den anderen Namen dieses Handys steht nur da, was bei ihnen läuft oder herauskam.
  let wer = lies("bierpong-wer"), formOffen = false;
  // Die Zeiten aller gescannten Becher, die dieses Handy kennt. Sie bleiben gespeichert, damit alte Wetten gleich abgerechnet bleiben.
  const gemerkt = lies(TREFFER), treffer = new Set(Array.isArray(gemerkt) ? gemerkt.filter(z => Number.isFinite(z) && z > Date.now() - 2 * RUNDEN_DAUER) : []);
  // Lag das Handy in der Tasche, fehlen ihm kurz die Scans von unterwegs. Bis sie nachgelesen sind, gilt keine Wette als abgelaufen.
  let wach = Date.now(), schlaf = 0;
  const stichzeit = () => Date.now() < wach + 7000 ? schlaf : Date.now();
  const standVon = konto => wurfStand(konto.wetten, [...treffer], stichzeit());
  // Casino: Fürs Roulette gilt ein Scan erst, wenn dieses Handy ihn gezeigt hat. Sonst stünde das Ergebnis vor der Zahl da.
  const DREH_MS = ruhig ? 0 : 4000, TEIL = 360 / KESSEL.length, KESSEL_GESEHEN = "bierpong-kessel";
  // Ohne gemerkten Stand (Handy von vor dieser Regel) gilt alles bisher Bekannte als gezeigt, sonst liefe jede alte Wette noch einmal durch
  let gesehen = Number(lies(KESSEL_GESEHEN) ?? Math.max(0, ...treffer)) || 0, dreht = 0, umdrehungen = 0, kesselImBild = false, enthuellt = false;
  const sichtbar = () => [...treffer].filter(z => z <= gesehen);
  const rouletteVon = konto => rouletteStand(konto.roulette, sichtbar());
  // Spielstand und Plan von jetzt, aus den Nachrichten des Kanals. malen() rechnet beides neu.
  let spielJetzt = { treffer: [], stand: new Map() }, planJetzt = null;
  const naechsterVon = konto => naechsterStand(konto.naechster, spielJetzt.treffer, planJetzt);
  let sortenJetzt = [];
  const sorteVon = konto => sorteStand(konto.sorte, sortenJetzt);
  // Abrechnung (logik.js): die Lage von jetzt, was die anderen Handys gemeldet haben (pro Name und Abschnitt die neueste Meldung),
  // und ob der Kanal ganz gelesen ist. Vorher wird nichts gebucht: Das Handy wüsste nicht, welcher Abschnitt läuft.
  const staende = new Map(), standGelesen = new Set(), wartend = [];
  let lage = abrechnungsLage([], 0), komplett = false, gelesen = false, leseVersuch = Date.now(), meldeUhr, abgerechnet = 0;
  const quote = fach => ({ .5: "halb", 2: "doppelt", 3: "dreifach" })[fach];
  const sortenName = k => k === "k" ? "König" : KATEGORIEN[k].name;
  // Worauf ein Name gerade setzt: Das geht mit seinem Stand an alle Handys und steht dort in der Runde (gueltigesLaufend in logik.js)
  const laufendVon = k => gueltigesLaufend([
    ...standVon(k).liste.filter(w => w.aus === null && !w.b).map(w => ["t", (w.ja ? "j" : "n") + w.minuten, w.ab]), // gebucht heißt entschieden, auch in den Sekunden nach dem Öffnen, in denen die Uhr noch nichts entscheidet
    ...naechsterVon(k).liste.filter(w => w.aus === null && !w.verfallen).map(w => ["n", `${w.plan}|${w.spiel}|${w.i}`, w.ab]),
    ...sorteVon(k).liste.filter(w => w.aus === null).map(w => ["s", w.k, w.ab]),
    ...rouletteVon(k).liste.filter(w => w.aus === null).map(w => ["r", w.feld, w.ab])]);
  function laufendText([art, wahl]) {
    if (art === "t") return `${wahl[0] === "j" ? "Becher" : "Kein Becher"} in ${wahl.slice(1)} Min.`;
    if (art === "r") return "Roulette: " + FELDER[wahl].name;
    if (art === "s") return "Sorte: " + sortenName(wahl);
    const [plan, spiel, i] = wahl.split("|"), lauf = planJetzt?.id === plan ? laufendesSpiel(planJetzt) : null;
    return lauf && lauf.r + "-" + lauf.m === spiel ? "Nächster: " + teamTeile(lauf.teams[i])[0] : ""; // ohne das Spiel im Plan gibt es keinen Teamnamen
  }
  // Dasselbe für die Namen der anderen Handys, aus ihrer Meldung für die laufende Runde. Was ein Becher oder die Uhr schon entschieden hat, steht nicht mehr da.
  function fremdLaufend() {
    const lauf = planJetzt?.id ? laufendesSpiel(planJetzt) : null, tisch = { becher: [...treffer], seiten: spielJetzt.treffer, spiel: lauf ? `${planJetzt.id}|${lauf.r}-${lauf.m}` : null };
    return [...staende.values()].filter(e => e.p === lage.offen && !konten.some(k => klein(k.name) === klein(e.name)))
      .flatMap(e => e.laeuft.filter(x => laufendOffen(x, tisch, Date.now())).map(x => [e.name, x]));
  }
  // Der gewählte Name: Für ihn gelten die Knöpfe in allen Reitern, auch Automat und 17 und 4
  const spieler = () => konten.find(k => k.name === wer) ?? konten[0];
  const ansage = zahl => zahl === 0 ? "Null" : zahl + (kesselFarbe(zahl) === "rot" ? " Rot" : " Schwarz");
  const wartet = ab => Date.now() < ab ? `Zählt in ${Math.ceil((ab - Date.now()) / 1000)} s` : "Der nächste Becher entscheidet.";
  const schluecke = n => n === 1 ? "1 Schluck" : n + " Schlücke";
  const mal = fach => fach === 3 ? "dreifach" : "doppelt", klein = name => name.toLowerCase();
  const dauer = minuten => minuten === 1 ? "einer Minute" : minuten + " Minuten";
  const setze = neu => { konten = neu; merke(KEY, konten); };
  const aendere = (name, mehr) => setze(konten.map(k => k.name === name ? { ...k, ...mehr } : k));
  const uhr = (w, jetzt) => jetzt < w.ab ? `Zählt in ${Math.ceil((w.ab - jetzt) / 1000)} s`
    : jetzt <= w.bis ? `Noch ${Math.floor((w.bis - jetzt) / 60000)}:${String(Math.floor((w.bis - jetzt) / 1000) % 60).padStart(2, "0")}` : "Wird ausgewertet …";
  function satz(w) {
    const n = zahl => kartenText(`{${zahl}}`, runde.stufe); // die Schlücke richten sich nach dem Härtegrad der Runde
    return w.aus ? `Gewonnen: ${w.ja ? "Ein Becher wurde getroffen" : `In ${dauer(w.minuten)} wurde kein Becher getroffen`}. ${w.fach > 1 ? `Die Serie zählt ${mal(w.fach)}. ` : ""}Verteile ${n(w.verteilen)}.`
      : `Verloren: ${w.ja ? `In ${dauer(w.minuten)} wurde kein Becher getroffen` : "Es wurde ein Becher getroffen"}. Trink ${n(w.trinken)}.`;
  }

  // Der Kasten des gewählten Namens zeigt die Knöpfe, die der anderen nur Lauf und Ergebnis (.wetter in stil.css)
  const kasten = konto => "mannschaft wetter" + (konto === spieler() ? " ich" : "");
  function kontoKasten(konto, i) {
    const stand = standVon(konto), letzte = stand.liste.at(-1), laeuft = letzte?.aus === null, fach = serienFach(stand.serie), n = zahl => kartenText(`{${zahl}}`, runde.stufe);
    // Ein Tipp setzt die Wette. Danach braucht das Handy niemanden mehr: Der nächste gescannte Becher oder die Uhr entscheidet.
    // Auf dem Knopf steht, was es zu verteilen gibt: Es geht um die Schlücke (Felix am 12.12.2026).
    const reihe = (ja, titel) => [el("h3", { id: `w-art-${i}-${ja}` }, titel), el("div", { class: "stufen drei", role: "group", "aria-labelledby": `w-art-${i}-${ja}` },
      ...Object.entries(WETT_ZEITEN).map(([minuten, zeit]) => {
        const gewinn = zeit[ja ? "ja" : "nein"] * fach;
        const knopf = el("button", { type: "button", class: "team", "data-f": `wette-${i}-${ja}-${minuten}`, "aria-label": `${titel} ${dauer(Number(minuten))}: verteile ${n(gewinn)}` },
          minuten + " Min.", el("span", {}, "verteile " + schluckZahl(gewinn, runde.stufe)));
        knopf.onclick = () => {
          aendere(konto.name, { wetten: [...konto.wetten, { t: Date.now(), minuten: Number(minuten), ja }], zuletzt: Date.now() });
          brummen(25);
          malen(`[data-f="laeuft-${i}"]`);
        };
        return knopf;
      }))];
    return el("section", { class: kasten(konto) }, el("h3", {}, konto.name),
      ...(laeuft ? [el("p", { class: "laeuft", "data-f": "laeuft-" + i, tabindex: "-1" }, `${letzte.ja ? "Ein Becher wird getroffen" : "Kein Becher wird getroffen"} in ${dauer(letzte.minuten)}. Stimmt das, verteilst du ${n(WETT_ZEITEN[letzte.minuten][letzte.ja ? "ja" : "nein"] * letzte.fach)}.`,
          el("span", { "data-ab": letzte.ab, "data-bis": letzte.bis }, uhr(letzte, Date.now())))]
        : [...(letzte ? [el("ul", { class: "ergebnis" }, el("li", letzte.aus ? { class: "gut" } : {}, satz(letzte)))] : []),
          ...(stand.serie ? [el("p", { class: "klein" }, `Serie ${stand.serie}.` + (fach > 1 ? ` Der nächste Gewinn zählt ${mal(fach)}.` : ""))] : []),
          ...reihe(true, "Ein Becher wird getroffen in"), ...reihe(false, "Kein Becher wird getroffen in")]));
  }

  // --- Nächster Treffer: Ein Tipp auf das Team, das als Nächstes trifft. Der nächste gescannte Becher mit Tischseite entscheidet.
  function naechsterKasten(konto, i, lauf, tore) {
    const letzte = naechsterVon(konto).liste.at(-1), n = zahl => kartenText(`{${zahl}}`, runde.stufe), kurz = j => teamTeile(lauf.teams[j])[0];
    if (letzte && letzte.aus === null && !letzte.verfallen) return el("section", { class: kasten(konto) }, el("h3", {}, konto.name),
      el("p", { class: "laeuft", "data-f": "naechster-" + i, tabindex: "-1" }, "Trifft als Nächstes", el("span", {}, kurz(letzte.i)), el("small", { "data-ab": letzte.ab }, wartet(letzte.ab))));
    const knoepfe = [0, 1].map(j => {
      const fach = tore[j] < tore[1 - j] ? 2 : 1; // wer auf den Rückstand setzt, gewinnt doppelt
      const knopf = el("button", { type: "button", class: "team", "data-f": `naechster-${i}-${j}` }, kurz(j), el("span", {}, "verteile " + n(NAECHSTER.verteilen * fach)));
      knopf.onclick = () => {
        aendere(konto.name, { naechster: [...konto.naechster, { t: Date.now(), plan: planJetzt.id, spiel: lauf.r + "-" + lauf.m, i: j, fach }], zuletzt: Date.now() });
        brummen(25);
        malen(`[data-f="naechster-${i}"]`);
      };
      return knopf;
    });
    return el("section", { class: kasten(konto) }, el("h3", {}, konto.name),
      ...(letzte?.verfallen ? [el("p", { class: "klein" }, "Das Spiel war vorbei, bevor ein Becher fiel. Die Wette ist verfallen.")]
        : letzte ? [el("ul", { class: "ergebnis" }, el("li", letzte.aus ? { class: "gut" } : {},
          letzte.aus ? `Gewonnen: Dein Team hat getroffen. Verteile ${n(letzte.verteilen)}.` : `Verloren: Das andere Team hat getroffen. Trink ${n(letzte.trinken)}.`))] : []),
      el("div", { class: "spiel", role: "group", "aria-label": `Wer trifft als Nächstes, ${konto.name}?` }, ...knoepfe));
  }

  // --- Nächste Sorte: Ein Tipp auf die Sorte des nächsten gescannten Bechers. Braucht kein Turnier.
  function sorteKasten(konto, i) {
    const letzte = sorteVon(konto).liste.at(-1), n = zahl => kartenText(`{${zahl}}`, runde.stufe), name = sortenName;
    const gefallen = k => k === "k" ? "Der Königsbecher ist gefallen" : `Ein ${KATEGORIEN[k].name}-Becher ist gefallen`;
    if (letzte?.aus === null) return el("section", { class: kasten(konto) }, el("h3", {}, konto.name),
      el("p", { class: "laeuft", "data-f": "sorte-" + i, tabindex: "-1" }, "Fällt als Nächstes", el("span", {}, name(letzte.k)), el("small", { "data-ab": letzte.ab }, wartet(letzte.ab))));
    const knoepfe = Object.keys(SORTE.verteilen).map(k => {
      const knopf = el("button", { type: "button", class: "team sorte " + k, "data-f": `sorte-${i}-${k}`, "aria-label": `${name(k)}: verteile ${n(SORTE.verteilen[k])}` },
        name(k), el("span", {}, "verteile " + schluckZahl(SORTE.verteilen[k], runde.stufe)));
      knopf.onclick = () => {
        aendere(konto.name, { sorte: [...konto.sorte, { t: Date.now(), k }], zuletzt: Date.now() });
        brummen(25);
        malen(`[data-f="sorte-${i}"]`);
      };
      return knopf;
    });
    return el("section", { class: kasten(konto) }, el("h3", {}, konto.name),
      ...(letzte ? [el("ul", { class: "ergebnis" }, el("li", letzte.aus ? { class: "gut" } : {},
        letzte.aus ? `Gewonnen: ${gefallen(letzte.gefallen)}. Verteile ${n(letzte.verteilen)}.` : `Verloren: ${gefallen(letzte.gefallen)}. Trink ${n(letzte.trinken)}.`))] : []),
      el("div", { class: "stufen zwei", role: "group", "aria-label": `Welche Sorte fällt als Nächstes, ${konto.name}?` }, ...knoepfe));
  }

  // --- Casino: Roulette. Der Kessel ist für alle derselbe, gesetzt wird pro Name.
  const kesselFarben = { gruen: "var(--licht)", rot: "#d42b36", schwarz: "var(--tinte)" };
  $("c-rad").style.background = `repeating-conic-gradient(rgb(255 255 255 / .6) 0 .7deg, transparent .7deg ${TEIL}deg), conic-gradient(${KESSEL.map((z, i) => `${kesselFarben[kesselFarbe(z)]} ${i * TEIL}deg ${(i + 1) * TEIL}deg`).join()})`;
  function kesselMalen() {
    const gezeigt = sichtbar().sort((x, y) => y - x), ziel = dreht || gezeigt[0], drehen = !!dreht;
    $("c-verlauf").replaceChildren(...gezeigt.slice(0, 8).map(z => { const zahl = kesselZahl(Math.floor(z / 1000)); return el("li", { class: "f-" + kesselFarbe(zahl) }, String(zahl)); }));
    if (!ziel) return;
    const zahl = kesselZahl(Math.floor(ziel / 1000)), rad = $("c-rad"), nabe = $("c-zahl");
    rad.classList.toggle("still", !drehen);
    // Das Fach der Zahl kommt unter die Kugel ganz oben. Jede Drehung legt fünf volle Runden drauf.
    rad.style.rotate = -(umdrehungen * 360 + (KESSEL.indexOf(zahl) + .5) * TEIL) + "deg";
    nabe.className = "nabe" + (drehen ? "" : " f-" + kesselFarbe(zahl));
    nabe.textContent = drehen ? "" : zahl;
    nabe.setAttribute("aria-label", drehen ? "Der Kessel dreht sich" : ansage(zahl));
  }
  function casinoKasten(konto, i) {
    const letzte = rouletteVon(konto).liste.at(-1), n = zahl => kartenText(`{${zahl}}`, runde.stufe);
    // Ein Tipp setzt, danach entscheidet der nächste gescannte Becher
    if (letzte?.aus === null) return el("section", { class: kasten(konto) }, el("h3", {}, konto.name),
      el("p", { class: "laeuft", "data-f": "kessel-" + i, tabindex: "-1" }, "Gesetzt auf", el("span", {}, FELDER[letzte.feld].name), el("small", { "data-ab": letzte.ab }, wartet(letzte.ab))));
    const knoepfe = Object.entries(FELDER).map(([feld, f]) => {
      const knopf = el("button", { type: "button", class: "team" + ({ rot: " f-rot", schwarz: " f-schwarz", zero: " f-gruen" }[feld] ?? ""), "data-f": `feld-${i}-${feld}`, "aria-label": `${f.name}: verteile ${n(f.verteilen)}` },
        f.name, el("span", {}, "verteile " + schluckZahl(f.verteilen, runde.stufe)));
      knopf.onclick = () => {
        aendere(konto.name, { roulette: [...konto.roulette, { t: Date.now(), feld }], zuletzt: Date.now() });
        brummen(25);
        malen(`[data-f="kessel-${i}"]`);
      };
      return knopf;
    });
    return el("section", { class: kasten(konto) }, el("h3", {}, konto.name),
      ...(letzte ? [el("ul", { class: "ergebnis" }, el("li", letzte.aus ? { class: "gut" } : {},
        letzte.aus ? `Gewonnen: ${ansage(letzte.zahl)}. Verteile ${n(letzte.verteilen)}.` : `Verloren: ${ansage(letzte.zahl)}. Trink ${n(letzte.trinken)}.`))] : []),
      el("div", { class: "stufen drei", role: "group", "aria-label": `Worauf setzt ${konto.name}?` }, ...knoepfe));
  }

  // --- Casino: Automat. Das Ergebnis steht beim Tippen fest und ist sofort gespeichert, die Walzen laufen nur noch aus.
  let walzenLaufen = false;
  const krone = WALZE.indexOf("👑");
  function automatMalen(wer) {
    if (walzenLaufen) return;
    const letzter = wer?.automat.letzter, frei = wer ? automatFrei(wer, [...treffer]) : 0, g = letzter && automatGewinn(letzter), n = zahl => kartenText(`{${zahl}}`, runde.stufe);
    [...$("a-walzen").children].forEach((walze, i) => walze.textContent = letzter ? WALZE[letzter[i]] : "");
    $("a-walzen").setAttribute("aria-label", letzter ? letzter.map(i => WALZE[i]).join(" ") : "Noch nicht gedreht");
    $("a-ergebnis").replaceChildren(...(g ? [el("li", g.verteilen ? { class: "gut" } : {},
      letzter.every(i => i === krone) ? `Jackpot! Verteile ${n(g.verteilen)}.` : g.verteilen ? `Drei gleiche. Verteile ${n(g.verteilen)}.`
        : g.trinken ? `Nichts. Trink ${n(g.trinken)}.` : "Zwei gleiche. Nichts zu trinken.")] : []));
    $("a-drehen").disabled = !frei;
    $("a-frei").textContent = !wer ? "Erst oben einen Namen eintragen." : frei > 1 ? frei + " Drehs frei." : frei ? "Ein Dreh frei." : "Kein Dreh frei. Der nächste Becher bringt einen.";
    $("a-regel").textContent = kartenText(`Drei gleiche: verteile {${automatGewinn([0, 0, 0]).verteilen}}. Drei Kronen: {${automatGewinn([krone, krone, krone]).verteilen}}. Zwei gleiche: nichts zu trinken. Sonst trinkst du {1}.`, runde.stufe);
  }
  $("a-drehen").onclick = () => {
    const wer = spieler();
    if (!wer || walzenLaufen || !automatFrei(wer, [...treffer])) return;
    const w = automatDreh(), g = automatGewinn(w);
    aendere(wer.name, { automat: { drehs: wer.automat.drehs + 1, letzter: w }, zuletzt: Date.now(), buch: sofortGebucht(wer, "automat", skaliert(g.verteilen), skaliert(g.trinken)) });
    brummen(25);
    const fertig = () => {
      walzenLaufen = false;
      malen("#a-drehen");
      if (g.verteilen) { ballregen(); brummen([40, 60, 40]); }
    };
    if (ruhig) return fertig();
    walzenLaufen = true;
    $("a-drehen").disabled = true;
    $("a-ergebnis").replaceChildren();
    $("a-frei").textContent = "";
    // Die Walzen bleiben nacheinander stehen
    const anfang = performance.now(), halt = [700, 1100, 1500];
    const uhr = setInterval(() => {
      const t = performance.now() - anfang;
      [...$("a-walzen").children].forEach((walze, i) => walze.textContent = WALZE[t >= halt[i] ? w[i] : Math.floor(Math.random() * WALZE.length)]);
      if (t >= halt[2]) { clearInterval(uhr); fertig(); }
    }, 70);
  };

  // --- Casino: 17 und 4. Die laufende Hand liegt im Konto: Neu laden rettet niemanden.
  const kartenBild = n => el("span", { class: "spielkarte" + ([1, 2].includes(Math.floor(n / 13)) ? " rot" : "") }, BLATT[n % 13] + BLATT_FARBEN[Math.floor(n / 13)] + "\uFE0E"); // FE0E: als Schriftzeichen, nicht als buntes Emoji
  // Wer sich überkauft hat, hat verloren, ohne dass die Bank noch zieht
  const beenden = hand => ({ ...hand, bank: handWert(hand.spieler) > 21 ? hand.bank : bankSpielt(hand.bank), fertig: true });
  function handSetzen(wer, hand, neueHaende = 0) {
    const aus = hand.fertig ? handAusgang(hand.spieler, hand.bank) : null;
    // Der Einsatz gilt wörtlich, ohne Härtegrad
    aendere(wer.name, { karten: { haende: wer.karten.haende + neueHaende, hand }, zuletzt: Date.now(), ...(aus && { buch: sofortGebucht(wer, "karten", HAND_ZAHLT[aus] * hand.einsatz, aus === "verloren" ? hand.einsatz : 0) }) });
    brummen(25);
    malen(`[data-f="b-karte"], [data-f="b-einsatz-${hand.einsatz}"]`);
    if (aus === "blackjack" || aus === "asse") { ballregen(); brummen([40, 60, 40]); }
  }
  const offeneHand = () => { const wer = spieler(), hand = wer?.karten.hand; return hand && !hand.fertig ? [wer, hand] : []; };
  function kartenMalen(wer) {
    const hand = wer?.karten.hand, teile = [], frei = wer ? kartenFrei(wer, [...treffer]) : 0;
    if (hand) {
      const s = handWert(hand.spieler), b = handWert(hand.bank), aus = hand.fertig ? handAusgang(hand.spieler, hand.bank) : null, e = hand.einsatz;
      teile.push(el("h3", {}, hand.fertig ? "Bank: " + b : "Bank"),
        el("div", { class: "blatt" }, ...hand.bank.map(kartenBild), ...(hand.fertig ? [] : [el("span", { class: "spielkarte zu", role: "img", "aria-label": "verdeckte Karte" }, "\u00a0")])),
        el("h3", {}, `${wer.name}: ${s}`), el("div", { class: "blatt" }, ...hand.spieler.map(kartenBild)));
      if (aus) teile.push(el("ul", { class: "ergebnis" }, el("li", HAND_ZAHLT[aus] ? { class: "gut" } : {},
        aus === "blackjack" || aus === "asse" ? `${aus === "asse" ? "Zwei Asse" : "21 mit zwei Karten"}. Verteile ${schluecke(HAND_ZAHLT[aus] * e)}.`
          : aus === "gewonnen" ? `Gewonnen: ${s} gegen ${b}. Verteile ${schluecke(HAND_ZAHLT[aus] * e)}.`
          : aus === "gleich" ? `Unentschieden: ${s} gegen ${b}.`
          : s > 21 ? `Überkauft mit ${s}. Trink ${schluecke(e)}.` : `Verloren: ${s} gegen ${b}. Trink ${schluecke(e)}.`)));
      else {
        const karte = el("button", { type: "button", class: "team", "data-f": "b-karte" }, "Karte"), bleiben = el("button", { type: "button", class: "team", "data-f": "b-bleiben" }, "Bleiben");
        karte.onclick = () => {
          const [spielt, offen] = offeneHand();
          if (!offen) return;
          const neu = { ...offen, spieler: [...offen.spieler, spielkarte()] };
          handSetzen(spielt, handWert(neu.spieler) >= 21 ? beenden(neu) : neu); // bei 21 ist Schluss, drüber auch
        };
        bleiben.onclick = () => { const [spielt, offen] = offeneHand(); if (offen) handSetzen(spielt, beenden(offen)); };
        teile.push(el("div", { class: "stufen zwei", role: "group", "aria-label": "Dein Zug" }, karte, bleiben));
      }
    }
    if (!hand || hand.fertig) teile.push(el("h3", { id: "b-einsatz-titel" }, "Einsatz in Schlücken"), el("div", { class: "stufen drei", role: "group", "aria-labelledby": "b-einsatz-titel" },
      ...Array.from({ length: KARTEN_EINSATZ_MAX }, (_, i) => {
        const knopf = el("button", { type: "button", class: "team", "data-f": "b-einsatz-" + (i + 1), "aria-label": schluecke(i + 1) + " setzen" }, String(i + 1));
        knopf.disabled = !frei;
        knopf.onclick = () => {
          const spielt = spieler();
          if (!spielt || offeneHand().length || !kartenFrei(spielt, [...treffer])) return;
          const neu = { einsatz: i + 1, spieler: [spielkarte(), spielkarte()], bank: [spielkarte()], fertig: false };
          handSetzen(spielt, handWert(neu.spieler) === 21 || zweiAsse(neu.spieler) ? beenden(neu) : neu, 1); // beides gewinnt sofort
        };
        return knopf;
      })));
    $("b-tisch").replaceChildren(...teile);
    $("b-frei").textContent = !wer ? "Erst oben einen Namen eintragen." : hand && !hand.fertig ? "" : frei > 1 ? frei + " Hände frei." : frei ? "Eine Hand frei." : "Keine Hand frei. Der nächste Becher bringt eine.";
    $("b-regel").textContent = "Gewonnen heißt Einsatz verteilen, verloren heißt Einsatz trinken. Zwei Asse gewinnen sofort. Sie zählen doppelt, 21 mit zwei Karten auch. Die Bank zieht bis 17.";
  }

  // --- Zwei Bereiche, Wetten und Casino, mit einem Reiter pro Spiel. Sie teilen sich Namen, Scans und Abrechnung.
  const UNTER = { wetten: { treffer: "Treffer", naechster: "Nächster", sieger: "Sieger", runde: "Runde" }, casino: { roulette: "Roulette", automat: "Automat", karten: "17 und 4" } };
  let reiter = location.hash === "#casino" || (location.hash !== "#wetten" && lies("bierpong-reiter") === "casino") ? "casino" : "wetten";
  const unter = Object.fromEntries(Object.entries(UNTER).map(([bereich, teile]) => [bereich, Object.hasOwn(teile, lies("bierpong-unter")?.[bereich]) ? lies("bierpong-unter")[bereich] : Object.keys(teile)[0]]));
  function zeigeReiter(neu, teil = unter[neu]) {
    reiter = neu;
    unter[reiter] = teil;
    merke("bierpong-reiter", reiter);
    merke("bierpong-unter", unter);
    document.querySelectorAll("#wetten [data-reiter]").forEach(stueck => stueck.hidden = stueck.dataset.reiter !== reiter || stueck.dataset.unter !== unter[reiter]);
    document.querySelectorAll("#w-reiter button").forEach(knopf => knopf.setAttribute("aria-pressed", knopf.dataset.zu === reiter));
    $("w-titel").textContent = reiter === "casino" ? "Casino" : "Wettbüro";
    document.title = $("w-titel").textContent + " – Davids Bierpong";
    einpassen($("w-titel"));
  }
  document.querySelectorAll("#w-reiter button").forEach(knopf => knopf.onclick = () => { zeigeReiter(knopf.dataset.zu); malen(`#w-reiter [data-zu="${reiter}"]`); });

  $("w-einsatz").append(...[1, 2, 3, 4, 5].map(zahl => {
    const knopf = el("button", { type: "button", class: "team", "data-f": "einsatz-" + zahl, "aria-label": schluecke(zahl) }, String(zahl));
    knopf.onclick = () => { einsatz = zahl; malen(`[data-f="einsatz-${zahl}"]`); };
    return knopf;
  }));

  // --- Abrechnung. Jedes Ergebnis wird einmal ins Buch seines Namens geschrieben, sobald dieses Handy es kennt: als Schlücke nach dem Härtegrad,
  // wie sie im Ergebnis stehen. An der Wette wird vermerkt, dass sie gebucht ist.
  const skaliert = zahl => zahl ? schluckZahl(zahl, runde.stufe) : 0;
  // Automat und 17 und 4 haben keine Liste, an der sich das vermerken ließe: Ihr Ergebnis kommt sofort ins Buch, in den laufenden Abschnitt. Neu laden rettet niemanden.
  // shortcut: Ist der Kanal gerade nicht ganz gelesen (eben aufgewacht, kein Netz), wartet die Buchung nur im Arbeitsspeicher und ist weg, wenn die Seite vorher geschlossen wird. Bei Bedarf im Konto speichern.
  const sofortGebucht = (konto, art, verteilen, trinken) => komplett ? gebucht(konto.buch, lage.offen, art, verteilen, trinken) : (wartend.push({ name: konto.name, art, verteilen, trinken }), konto.buch);
  function buchen(stand) {
    if (!komplett) return;
    const neu = konten.map(k => {
      let { buch, sieger } = k;
      const mehr = {};
      for (const [art, feld, liste] of [["treffer", "wetten", standVon(k).liste], ["roulette", "roulette", rouletteVon(k).liste], ["naechster", "naechster", naechsterVon(k).liste], ["sorte", "sorte", sorteVon(k).liste]]) {
        const fertig = liste.filter(w => w.aus !== null && !w.b);
        for (const w of fertig) buch = gebucht(buch, buchAbschnitt(lage, w.zeit), art, skaliert(w.verteilen), skaliert(w.trinken));
        if (fertig.length) mehr[feld] = k[feld].map(w => fertig.some(f => f.t === w.t) ? { ...w, b: true } : w);
      }
      // Siegerwetten stehen auf dem Kanal. Korrigiert der Spielleiter den Sieger, wird die alte Buchung zurückgenommen und neu gebucht.
      for (const w of stand.wetten) {
        if (w.wer !== klein(k.name)) continue;
        const platz = w.plan + "|" + w.spiel, alt = sieger[platz], jetzt = w.gewonnen === null ? null : [w.gewonnen ? w.verteilen : 0, w.gewonnen ? 0 : w.einsatz];
        if (alt && (!jetzt || alt[1] !== jetzt[0] || alt[2] !== jetzt[1])) {
          buch = gebucht(buch, alt[0], "sieger", -alt[1], -alt[2]);
          sieger = Object.fromEntries(Object.entries(sieger).filter(([x]) => x !== platz));
        }
        if (jetzt && !sieger[platz]) {
          const ende = lage.schnitte.findLast(s => s.grund === "ende" && s.plan === w.plan && s.spiel === w.spiel), p = buchAbschnitt(lage, ende?.zeit ?? Infinity);
          buch = gebucht(buch, p, "sieger", ...jetzt);
          sieger = { ...sieger, [platz]: [p, ...jetzt] };
        }
      }
      for (const x of wartend) if (x.name === k.name) buch = gebucht(buch, lage.offen, x.art, x.verteilen, x.trinken);
      return buch === k.buch && sieger === k.sieger && !Object.keys(mehr).length ? k : { ...k, ...mehr, buch, sieger };
    });
    wartend.length = 0;
    if (neu.some((k, i) => k !== konten[i])) setze(neu);
  }
  // Was im Buch steht und worauf jemand gerade setzt, erfahren die anderen Handys: eine Meldung pro Name und Abschnitt, wenn sich etwas geändert hat.
  // Kurz gesammelt, damit ein Becher, der drei Wetten entscheidet, eine Meldung auslöst und nicht drei.
  const meldeText = (k, p) => JSON.stringify([k.buch[p] ?? {}, p === lage.offen ? laufendVon(k) : []]);
  const ungemeldet = () => konten.flatMap(k => [...new Set([...lage.faellig, lage.offen])].map(p => [k.name, p, meldeText(k, p)]).filter(([, p, text]) => (k.gemeldet[p] ?? "[{},[]]") !== text));
  function melden() {
    if (!komplett || meldeUhr || !ungemeldet().length) return;
    meldeUhr = setTimeout(async () => {
      let geschafft = true;
      for (const [name, p, text] of ungemeldet()) {
        const [posten, laeuft] = JSON.parse(text);
        try { await tischSenden({ art: "stand", name, p, posten, laeuft, z: Date.now() }); } catch { geschafft = false; break; }
        setze(konten.map(k => k.name === name ? { ...k, gemeldet: { ...k.gemeldet, [p]: text } } : k));
      }
      // Ohne Netz: später noch einmal. Sonst nachsehen, ob inzwischen Neues dazugekommen ist.
      meldeUhr = geschafft ? undefined : setTimeout(() => { meldeUhr = undefined; melden(); }, 20000);
      if (geschafft) melden();
    }, 1500);
  }
  // Alles, was sich aus den Nachrichten des Kanals ergibt, neu rechnen und buchen
  function rechnen() {
    const jetzt = Date.now(), alle = [...bekannt.values()], t = turnierStand(alle, jetzt)?.t ?? null, stand = wettStand(alle, jetzt);
    spielJetzt = spielstand(alle, jetzt);
    planJetzt = t;
    sortenJetzt = sortenTreffer(alle, jetzt);
    lage = abrechnungsLage(alle, jetzt);
    buchen(stand);
    return { jetzt, t, stand };
  }

  // Woran die Uhr merkt, dass sich etwas entschieden hat und neu gemalt werden muss
  const zustand = () => konten.map(k => standVon(k).liste.map(w => w.aus).join()).join("|") + "#" + fremdLaufend().length;
  function malen(fokus) {
    // Zeichnet die Seite von selbst neu (Nachricht, Uhr, Kessel kommt ins Bild), bleibt der Fokus auf dem Knopf, auf dem er war
    const aktiv = document.activeElement;
    if (!fokus && aktiv?.dataset.f && $("wetten").contains(aktiv)) fokus = `[data-f="${aktiv.dataset.f}"]`;
    const { jetzt, t, stand } = rechnen();
    let jubel = false;
    melden();
    // Was an den Namen steht: die Abrechnung, solange sie dasteht, sonst der laufende Abschnitt. Verteilen und Trinken einzeln, nichts wird verrechnet.
    const andere = [...staende.values()], zahlen = z => [z?.verteilen && "+" + z.verteilen, z?.trinken && "−" + z.trinken].filter(Boolean).join(" ") || "0";

    // --- Namen und Reiter
    // Die Namen dieses Handys als Pillen, der gewählte gilt in allen Reitern. Das Namensfeld steht da, bis der erste Name da ist, danach hinter dem Plus.
    const meins = spieler();
    $("w-namen").hidden = !konten.length;
    const plus = el("button", { type: "button", class: "plus", "data-f": "name-plus", "aria-label": "Namen hinzufügen oder entfernen", "aria-expanded": formOffen }, "+");
    plus.onclick = () => { formOffen = !formOffen; malen(formOffen ? "#w-name" : '[data-f="name-plus"]'); };
    $("w-namen").replaceChildren(...konten.map((k, i) => {
      const knopf = el("button", { type: "button", "data-f": "name-" + i, "aria-pressed": k === meins }, k.name, el("small", {}, zahlen(tafelStand([], [k], lage.faellig.length ? lage.faellig : [lage.offen])[0])));
      knopf.onclick = () => { merke("bierpong-wer", wer = k.name); malen(`[data-f="name-${i}"]`); };
      return knopf;
    }), plus);
    $("w-form").hidden = konten.length > 0 && !formOffen;
    $("w-name-titel").textContent = konten.length ? "Noch jemand auf diesem Handy?" : "Wer wettet auf diesem Handy?";
    $("w-weg").hidden = !meins;
    $("w-weg").textContent = meins ? meins.name + " entfernen" : "";
    $("w-weg").onclick = () => {
      if (!confirm(`${meins.name} entfernen? Offene Wetten sind dann weg.`)) return;
      setze(konten.filter(k => k.name !== meins.name));
      formOffen = false;
      malen(konten.length ? '[data-f="name-0"]' : "#w-name");
    };
    // Ein Reiter pro Spiel. Der Punkt am Reiter heißt: Hier läuft eine Wette des gewählten Namens. Bei „Runde“: Die Abrechnung steht da.
    const offen = { runde: lage.faellig.length > 0, ...(meins && {
      treffer: standVon(meins).liste.at(-1)?.aus === null,
      naechster: [naechsterVon(meins).liste.at(-1)].some(w => w && w.aus === null && !w.verfallen) || sorteVon(meins).liste.at(-1)?.aus === null,
      sieger: !!t?.id && stand.wetten.some(w => w.wer === klein(meins.name) && w.plan === t.id && w.gewonnen === null),
      roulette: rouletteVon(meins).liste.at(-1)?.aus === null,
      karten: !!meins.karten.hand && !meins.karten.hand.fertig,
    }) };
    $("w-unter").replaceChildren(...Object.entries(UNTER[reiter]).map(([teil, name]) => {
      const knopf = el("button", { type: "button", "data-f": "unter-" + teil, "aria-pressed": teil === unter[reiter], ...(offen[teil] && { class: "offen", "aria-label": name + (teil === "runde" ? ", Abrechnung" : ", Wette läuft") }) }, name);
      knopf.onclick = () => { zeigeReiter(reiter, teil); malen(`[data-f="unter-${teil}"]`); };
      return knopf;
    }));

    // --- Treffer-Wette
    $("w-leer").hidden = konten.length > 0;
    $("w-konten").replaceChildren(...konten.map(kontoKasten));
    const letzter = Math.max(...treffer);
    $("w-treffer").textContent = !konten.length ? "" : treffer.size ? `Letzter gescannter Becher: ${new Date(letzter).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr.` : "Noch kein Becher gescannt.";
    $("w-regel").textContent = kartenText(`Die Wette zählt ab ${WETT_VORLAUF / 1000} Sekunden nach dem Setzen. Verloren heißt {1} trinken, bei „Kein Becher wird getroffen“ {2}. Nach 3 Gewinnen am Stück zählt der nächste doppelt, nach 6 dreifach.`, runde.stufe);
    bild = zustand();
    // Ballregen für frisch gewonnene Wetten, nicht für alte beim Öffnen der Seite
    for (const k of konten) for (const w of standVon(k).liste) if (w.aus) {
      const platz = k.name + "|" + w.t;
      jubel ||= !gefeiert.has(platz) && jetzt - w.bis < 5 * 60000;
      gefeiert.add(platz);
    }

    // --- Nächster Treffer: das laufende Spiel mit seinem Stand
    const lauf = t?.id ? laufendesSpiel(t) : null, tore = (lauf && spielJetzt.stand.get(`${t.id}|${lauf.r}-${lauf.m}`)) ?? [0, 0];
    $("n-stand").hidden = !lauf;
    $("n-stand").replaceChildren(...(lauf ? [0, 1].flatMap(j => [el("span", {}, teamTeile(lauf.teams[j])[0]), " ", el("strong", {}, String(tore[j]))]) : []));
    $("n-hinweis").textContent = !lauf ? "Dafür muss ein Spiel im Turnierplan laufen." : !konten.length ? "Erst oben einen Namen eintragen." : "";
    $("n-konten").replaceChildren(...(lauf ? konten.map((k, i) => naechsterKasten(k, i, lauf, tore)) : []));
    $("n-regel").textContent = lauf && konten.length ? kartenText(`Daneben heißt {${NAECHSTER.trinken}} trinken. Es zählen Becher mit ${SEITEN.a} oder ${SEITEN.b} auf dem Sticker.`, runde.stufe) : "";
    for (const k of konten) for (const w of naechsterVon(k).liste) if (w.aus) {
      const platz = k.name + "|naechster|" + w.t;
      jubel ||= !gefeiert.has(platz) && jetzt - wach > 4000;
      gefeiert.add(platz);
    }

    // --- Nächste Sorte
    $("s-konten").replaceChildren(...konten.map(sorteKasten));
    $("s-regel").textContent = konten.length ? kartenText(`Daneben heißt {${SORTE.trinken}} trinken.`, runde.stufe) : "Erst oben einen Namen eintragen.";
    for (const k of konten) for (const w of sorteVon(k).liste) if (w.aus) {
      const platz = k.name + "|sorte|" + w.t;
      jubel ||= !gefeiert.has(platz) && jetzt - wach > 4000;
      gefeiert.add(platz);
    }

    // --- Casino
    $("c-konten").replaceChildren(...konten.map(casinoKasten));
    $("c-regel").textContent = kartenText("Daneben heißt {1} trinken.", runde.stufe); // was ein Feld bringt, steht auf seinem Knopf
    kesselMalen();
    const spielt = spieler();
    automatMalen(spielt);
    kartenMalen(spielt);
    for (const k of konten) for (const w of rouletteVon(k).liste) if (w.aus) {
      const platz = k.name + "|kessel|" + w.t;
      jubel ||= !gefeiert.has(platz) && (enthuellt || jetzt - wach > 4000);
      gefeiert.add(platz);
    }
    enthuellt = false;

    // --- Siegerwette: die offenen Spiele des geteilten Turnierplans
    const setzer = spieler();
    [...$("w-einsatz").children].forEach((knopf, i) => knopf.setAttribute("aria-pressed", i + 1 === einsatz));
    const kaesten = [], siegOffen = []; // siegOffen: die Wetten auf Spiele, die noch laufen, für die Runde
    let offene = 0;
    if (t?.id) for (let r = 0, runden = rundenAnzahl(t); r < runden; r++) for (let m = 0; m < t.runde1.length >> r; m++) {
      const [a, b] = paarung(t, r, m), spiel = r + "-" + m, gewinner = sieger(t, r, m);
      if (a === null || b === null) continue;
      const wetten = stand.wetten.filter(w => w.plan === t.id && w.spiel === spiel && (w.team === a || w.team === b));
      if (gewinner) {
        if (wetten.length) kaesten.push(el("section", { class: "wettspiel" }, el("h3", {}, `${rundenName(r, runden)}: ${teamTeile(gewinner)[0]} hat gewonnen`),
          el("ul", { class: "ergebnis" }, ...wetten.map(w => el("li", w.gewonnen ? { class: "gut" } : {}, `${w.name} ${w.gewonnen ? "verteilt" : "trinkt"} ${schluecke(w.gewonnen ? w.verteilen : w.einsatz)}.`)))));
        continue;
      }
      offene++;
      siegOffen.push(...wetten);
      const gewaehlt = [a, b].includes(auswahl[spiel]) ? auswahl[spiel] : null, darf = setzer && !wetten.some(w => w.wer === klein(setzer.name));
      const toreHier = spielJetzt.stand.get(`${t.id}|${spiel}`) ?? [0, 0];
      const teamKnopf = (name, i) => {
        const [kopf, mitglieder] = teamTeile(name), f = `team-${spiel}-${i}`, fach = siegQuote(toreHier[i] - toreHier[1 - i]); // die Quote von jetzt: Rückstand bringt mehr, Vorsprung weniger
        const knopf = el("button", { type: "button", class: "team", "data-f": f, "aria-pressed": name === gewaehlt }, kopf, ...(mitglieder ? [" ", el("span", {}, mitglieder)] : []), " ", el("span", { class: "quote" }, `verteile ${schluecke(Math.ceil(einsatz * fach))}${fach !== 1 ? `, zählt ${quote(fach)}` : ""}`));
        knopf.onclick = () => { auswahl[spiel] = name; malen(`[data-f="${f}"]`); };
        return knopf;
      };
      const setzen = el("button", { type: "button", class: "knopf", "data-f": "setzen-" + spiel }, gewaehlt ? `${schluecke(einsatz)} auf ${teamTeile(gewaehlt)[0]} setzen` : "Erst ein Team antippen");
      setzen.disabled = !gewaehlt || beschaeftigt;
      setzen.onclick = () => senden({ art: "wette", name: setzer.name, wette: { plan: t.id, spiel, team: gewaehlt, einsatz } });
      kaesten.push(el("section", { class: "wettspiel" }, el("h3", {}, rundenName(r, runden)),
        ...(darf ? [el("div", { class: "spiel", role: "group", "aria-label": "Auf wen setzt du?" }, teamKnopf(a, 0), teamKnopf(b, 1)), setzen] : [el("p", {}, `${teamTeile(a)[0]} gegen ${teamTeile(b)[0]}`)]),
        el("ul", { class: "wettliste" }, ...wetten.map(w => el("li", {}, `${w.name}: ${schluecke(w.einsatz)} auf ${teamTeile(w.team)[0]}${w.fach !== 1 ? `, zählt ${quote(w.fach)}` : ""}`)))));
    }
    $("w-spiele").replaceChildren(...kaesten);
    $("w-setzen").hidden = !offene || !konten.length;
    $("w-sieg-hinweis").textContent = !t ? "Dafür braucht es einen Turnierplan. Zwei Teams reichen."
      : !t.id ? "Mit diesem alten Plan geht das nicht. Startet ein neues Turnier."
      : !offene ? "Gerade ist kein Spiel offen."
      : !konten.length ? "Erst oben einen Namen eintragen." : "";

    // --- Runde: die Liste für alle Handys. Oben die Abrechnung der letzten Runde, solange sie dasteht (in Worten), darunter die laufende Runde (als +3 −1).
    // Unter jedem Namen steht, woraus die Zahlen entstanden sind und worauf er gerade setzt.
    const setzt = new Map(); // Name klein → [Name, Texte]
    const dazu = (name, text) => { if (text) (setzt.get(klein(name)) ?? setzt.set(klein(name), [name, []]).get(klein(name)))[1].push(text); };
    for (const k of konten) for (const x of laufendVon(k)) dazu(k.name, laufendText(x));
    for (const [name, x] of fremdLaufend()) dazu(name, laufendText(x));
    for (const w of siegOffen) dazu(w.name, `Sieger: ${w.einsatz} auf ${teamTeile(w.team)[0]}`);
    const zeile = (z, worte) => el("li", {}, el("span", {}, z.name, el("small", {}, postenText(z.posten)),
        ...(!worte && setzt.has(klein(z.name)) ? [el("span", { class: "setzt" }, "setzt auf ", ...setzt.get(klein(z.name))[1].map(text => el("i", {}, text)))] : [])), el("div", {},
      ...(z.verteilen ? [el("b", { class: "plus" }, ...(worte ? ["verteilt ", el("i", {}, String(z.verteilen))] : ["+" + z.verteilen]))] : []),
      ...(z.trinken ? [el("b", {}, ...(worte ? ["trinkt ", el("i", {}, String(z.trinken))] : ["−" + z.trinken]))] : [])));
    const steht = lage.faellig.length > 0, faellig = tafelStand(andere, konten, lage.faellig), zahlenZeilen = tafelStand(andere, konten, [lage.offen]);
    // Wer nur gesetzt hat und noch kein Ergebnis, steht darunter
    const laufend = [...zahlenZeilen, ...[...setzt].filter(([name]) => !zahlenZeilen.some(z => klein(z.name) === name)).map(([, [name]]) => ({ name, verteilen: 0, trinken: 0, posten: {} })).sort((x, y) => x.name.localeCompare(y.name, "de"))];
    $("r-faellig").hidden = !steht;
    $("r-grund").textContent = !steht ? "" : lage.letzter.grund === "neu" ? "Der Spielleiter hat abgerechnet."
      : `${rundenName(Number(lage.letzter.spiel.split("-")[0]), lage.letzter.runden)}: ${teamTeile(lage.letzter.sieger)[0]} hat gewonnen.`;
    $("r-abrechnung").replaceChildren(...faellig.map(z => zeile(z, true)));
    $("r-nichts").hidden = faellig.length > 0;
    $("r-titel").textContent = steht ? "Nächste Runde" : "Diese Runde";
    $("r-laeuft").replaceChildren(...laufend.map(z => zeile(z, false)));
    $("r-leer").hidden = laufend.length > 0;
    // Eine neue Abrechnung soll niemand verpassen. Nicht für eine, die beim Öffnen der Seite schon dasteht.
    if (steht && lage.letzter.zeit !== abgerechnet && gelesen) brummen([40, 60, 40]);
    if (steht) abgerechnet = lage.letzter.zeit;
    gelesen ||= komplett;

    // Gewinnt ein Name von diesem Handy seine Siegerwette, regnet es auch Bälle. Nicht für Altes, das beim Öffnen der Seite hereinkommt.
    for (const w of stand.wetten) if (w.gewonnen && konten.some(k => klein(k.name) === w.wer)) {
      const platz = [w.plan, w.spiel, w.wer].join("|");
      jubel ||= !gefeiert.has(platz) && jetzt - wach > 4000;
      gefeiert.add(platz);
    }
    if (jubel) { ballregen(); brummen([40, 60, 40]); }
    if (fokus) document.querySelector(fokus)?.focus({ preventScroll: true }); // die Knöpfe wurden neu gebaut, Fokus zurückholen
  }
  // Jede Sekunde: die Uhren der laufenden Wetten weiterstellen. Hat sich eine Wette entschieden, wird alles neu gemalt.
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    if (!komplett && Date.now() - leseVersuch > 15000) { leseVersuch = Date.now(); lesen(); }
    if (zustand() !== bild) return malen();
    for (const anzeige of document.querySelectorAll("#w-konten [data-bis]")) anzeige.textContent = uhr({ ab: Number(anzeige.dataset.ab), bis: Number(anzeige.dataset.bis) }, Date.now());
    for (const anzeige of document.querySelectorAll("#c-konten [data-ab], #n-konten [data-ab], #s-konten [data-ab]")) anzeige.textContent = wartet(Number(anzeige.dataset.ab));
  }, 1000);

  // Der Kessel dreht für eine Wette erst, wenn er im Bild ist, auch wenn die Zahl längst feststeht (kesselSchritt in logik.js)
  function kesselWeiter(live = 0, nachDrehung = false) {
    if (dreht) return;
    const schritt = kesselSchritt(konten.flatMap(k => k.roulette), [...treffer], gesehen, { schautZu: kesselImBild && document.visibilityState === "visible", live, nachDrehung });
    const zeigen = z => { if (z !== gesehen) merke(KESSEL_GESEHEN, gesehen = z); };
    zeigen(schritt.gesehen);
    if (!schritt.drehen) return;
    if (!DREH_MS) { zeigen(schritt.drehen); enthuellt = true; return kesselWeiter(); } // ohne Bewegung steht die Zahl gleich da
    dreht = schritt.drehen; umdrehungen += 5;
    kesselMalen();
    if (!live) $("c-rad").scrollIntoView({ block: "nearest", behavior: "smooth" }); // die eigene Drehung soll niemand verpassen
    setTimeout(() => { zeigen(dreht); dreht = 0; enthuellt = true; kesselWeiter(0, true); malen(); }, DREH_MS + 30);
  }
  new IntersectionObserver(([kessel]) => { kesselImBild = kessel.isIntersecting; if (kesselImBild) { kesselWeiter(); malen(); } }).observe($("c-rad").closest("section"));
  function aufnehmen(nachrichten, ganz) {
    let neu = !!ganz && !komplett, frisch = 0;
    if (ganz) komplett = true;
    for (const n of nachrichten) {
      const e = n && typeof n.id === "string" && !bekannt.has(n.id) && !standGelesen.has(n.id) && tischEreignis(n, Date.now());
      if (e?.art === "stand") { // was ein anderes Handy für einen Namen meldet: pro Name und Abschnitt zählt die neueste Meldung
        const platz = e.p + "|" + klein(e.name);
        standGelesen.add(n.id);
        if (!staende.has(platz) || neuereRunde(staende.get(platz), e) === e) staende.set(platz, e);
        neu = true;
        continue;
      }
      if (!e || !["turnier", "wette", "treffer", "wetten-neu"].includes(e.art)) continue;
      neu = !!bekannt.set(n.id, n);
      if (e.art !== "treffer") continue;
      if (!treffer.has(e.zeit * 1000)) frisch = Math.max(frisch, e.zeit * 1000);
      treffer.add(e.zeit * 1000);
    }
    if (!neu) return;
    rechnen(); // erst buchen, was sich bis hierher entschieden hat, dann leeren: So steht es in der Abrechnung des Spielleiters
    if (komplett && wettenLeeren(wettenNeu([...bekannt.values()], Date.now()))) konten = gueltigeKonten(lies(KEY), Date.now());
    merke(TREFFER, [...treffer].sort((x, y) => x - y).slice(-500));
    // „live“: Der Scan kommt herein, während die Seite schon offen ist
    if (frisch) kesselWeiter(Date.now() - wach > 4000 ? frisch : 0);
    malen();
  }
  // Eine Siegerwette geht an alle
  async function senden(inhalt) {
    if (beschaeftigt) return;
    beschaeftigt = true;
    malen();
    $("w-status").textContent = "";
    try {
      aufnehmen([await tischSenden({ ...inhalt, z: Date.now() })]); // gilt hier sofort, die anderen Handys bekommen es über den Kanal
    } catch {
      $("w-status").textContent = "Hat nicht geklappt. Netz prüfen und noch mal versuchen.";
    }
    beschaeftigt = false;
    malen();
  }

  $("w-form").onsubmit = e => {
    e.preventDefault();
    const name = gueltigerName($("w-name").value);
    const fehler = !name ? "Trag einen Namen ein."
      : konten.some(k => klein(k.name) === klein(name)) ? `„${name}“ wettet schon auf diesem Handy.`
      : konten.length >= WETTER_MAX ? `Mehr als ${WETTER_MAX} Namen pro Handy gehen nicht.` : "";
    $("w-fehler").textContent = fehler;
    if (fehler) return;
    setze([...konten, neuesKonto(name, Date.now())]);
    $("w-name").value = "";
    merke("bierpong-wer", wer = name);
    formOffen = false;
    malen();
  };

  zeige("wetten");
  zeigeReiter(reiter);
  kesselWeiter();
  malen();
  const lesen = tischHoeren(aufnehmen);
  lesen(); // einmal alles auf einmal: Erst danach wird gebucht
  // Die Schlücke richten sich nach dem Härtegrad der Runde
  const nachsehen = () => { const vorher = runde.stufe; holeRunde().then(() => runde.stufe !== vorher && malen()); };
  nachsehen();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return void (schlaf = Date.now());
    wach = Date.now();
    komplett = false; // was in der Tasche verpasst wurde, liest tischHoeren gerade nach: Bis dahin wird nichts gebucht
    leseVersuch = Date.now();
    nachsehen();
    kesselWeiter();
    malen();
    setTimeout(lesen, 6000); // Scans der letzten Sekunden zeigt der Dienst neuen Verbindungen erst etwas später
  });
}

// ---------- Spielleiter: stellt den Härtegrad für alle um ----------
function spielleiterStarten() {
  let beschaeftigt = false;

  function malen() {
    $("l-stufen").replaceChildren(...Object.entries(STUFEN).map(([id, s]) => {
      const knopf = el("button", { type: "button", class: "team", "aria-pressed": id === runde.stufe }, el("strong", {}, s.name), el("span", {}, s.kurz));
      knopf.disabled = beschaeftigt;
      knopf.onclick = () => id !== runde.stufe && senden(id);
      return knopf;
    }));
    $("l-wetten-neu").disabled = beschaeftigt;
  }
  // Fällt das Spielleiter-Handy aus, leitet sonst niemand mehr: Ein zweites Handy scannt den Code und leitet mit.
  $("l-mit").onclick = () => {
    $("mitleiter").showModal();
    lobbyQr($("ml-qr"), "p=spielleiter&", "Der QR-Code geht gerade nicht. Netz prüfen und noch mal tippen.");
  };
  $("l-lobby-neu").onclick = () => {
    if (!confirm("Neue Lobby erstellen? Teams, Turnier und Wetten der jetzigen Lobby sind dann auf diesem Handy weg.")) return;
    lobbyAufmachen();
    location.href = "./";
  };
  // Rechnet für alle ab. Jedes Handy bucht, was bis dahin entschieden ist, und leert dann seine Konten: Serien und offene Wetten sind weg.
  $("l-wetten-neu").onclick = async () => {
    if (!confirm("Jetzt abrechnen? Offene Wetten und Serien sind danach bei allen weg.")) return;
    const status = $("l-wetten-status");
    beschaeftigt = true;
    malen();
    status.textContent = status.className = "";
    try {
      await tischSenden({ art: "wetten-neu", z: Date.now() }); // auch dieses Handy bucht und leert erst im Wettbüro, wie alle anderen: Hier ließe sich nichts buchen
      status.textContent = "Abgerechnet.";
    } catch {
      status.className = "fehler";
      status.textContent = "Hat nicht geklappt. Netz prüfen und noch mal tippen.";
    }
    beschaeftigt = false;
    malen();
  };
  async function senden(stufe) {
    beschaeftigt = true;
    malen();
    $("l-status").textContent = "";
    try {
      const z = Date.now();
      const antwort = await fetch(kanal("runde"), { method: "POST", body: JSON.stringify({ stufe, z }) });
      if (!antwort.ok) throw antwort.status;
      const { time } = await antwort.json().catch(() => ({}));
      const zeit = Number.isFinite(time) ? time : Math.floor(z / 1000);
      // Gilt sofort. Nachlesen wäre falsch: Der Dienst zeigt die eigene Nachricht oft erst Sekunden später.
      merke("bierpong-runde", runde = gueltigeRunde({ stufe, bis: zeit * 1000 + RUNDEN_DAUER, zeit, z }, Date.now()));
    } catch {
      $("l-status").textContent = "Hat nicht geklappt. Netz prüfen und noch mal tippen.";
    }
    beschaeftigt = false;
    malen();
    if (document.activeElement === document.body) document.querySelector('#l-stufen [aria-pressed="true"]:not(:disabled)')?.focus(); // die Knöpfe wurden neu gebaut
  }

  document.title = "Spielleiter – Davids Bierpong";
  zeige("spielleiter");
  malen();
  const nachsehen = () => beschaeftigt || holeRunde().then(malen);
  nachsehen();
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && nachsehen()); // ein zweites Spielleiter-Handy kann umgestellt haben
}

// ---------- Widmung ----------
function davidStarten() {
  document.title = "Alles Gute, David";
  zeige("david");
  setTimeout(ballregen, 900); // wenn der Ball gelandet ist
}
