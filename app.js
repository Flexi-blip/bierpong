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
const zeige = id => document.querySelectorAll("main").forEach(m => m.hidden = m.id !== id);
const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
const brummen = ms => { try { navigator.vibrate?.(ms); } catch {} };
// Umbauen mit sichtbarem Übergang: Was vorher und nachher denselben Namen trägt, wandert an seinen neuen Platz.
const sanft = aendern => {
  if (!document.startViewTransition || ruhig) return aendern();
  document.startViewTransition(aendern).ready.catch(() => {}); // lässt der Browser den Übergang aus, ist die Seite trotzdem aktuell
};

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
// Der Stand liegt als Nachricht beim freien Dienst ntfy.sh und verfällt dort nach 12 Stunden: Dann ist die Runde vorbei.
// Es gibt bewusst keinen Schlüssel. Wer diese Adresse kennt, kann den Härtegrad umstellen, mehr nicht.
const RUNDE = "https://ntfy.sh/bierpong-runde-eeb0e7a145";
let runde = gueltigeRunde(lies("bierpong-runde"), Date.now());
async function holeRunde() {
  try {
    const antwort = await fetch(RUNDE + "/json?poll=1&since=all", { cache: "no-store", signal: AbortSignal.timeout?.(4000) });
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
  if (!window.jsQR) await new Promise((geladen, fehler) => {
    const skript = el("script", { src: "fremd/jsqr.js" });
    skript.onload = geladen;
    skript.onerror = fehler;
    document.head.append(skript);
  });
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
async function scannerOeffnen() {
  const dialog = $("scanner"), video = $("sc-video"), status = $("sc-status");
  if (dialog.open) return;
  let strom = null;
  status.textContent = "Halte den Code des getroffenen Bechers in den Rahmen.";
  // Geht der Scan nicht (nasser Sticker, keine Kamera), zieht ein Tipp auf die Becherfarbe dieselbe Karte.
  $("sc-becher").replaceChildren(...Object.entries(KATEGORIEN).map(([k, sorte]) =>
    el("a", { class: "becher " + k, href: "?k=" + k, "aria-label": sorte.name + ": Karte ziehen" }, el("span", { "aria-hidden": "true" }, sorte.symbol))));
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
      const k = text && kategorieAusCode(text, KATEGORIEN);
      if (k) {
        brummen(25);
        dialog.close();
        location.href = "?k=" + k; // immer die eigene Seite, egal was im Code steht
        return;
      }
      if (text) status.textContent = "Das ist kein Becher-Code. Halte einen Becher in den Rahmen.";
      await new Promise(weiter => setTimeout(weiter, 120));
    }
  } catch {
    status.textContent = "Der Scanner startet nicht. Erlaube den Zugriff auf die Kamera oder tipp unten die Farbe des Bechers an.";
  }
}

// ---------- Der Tisch: Anmeldungen, Teams und Turnierplan für alle Handys ----------
// Sie liegen als Nachrichten auf einem eigenen Kanal desselben Dienstes wie die Runde. Jeder kann dort schreiben: logik.js prüft alles.
const TISCH = "https://ntfy.sh/bierpong-tisch-81f9eed459";
async function tischSenden(inhalt) {
  const body = JSON.stringify(inhalt);
  if (new Blob([body]).size > 4000) throw new Error("zu lang"); // Längeres nimmt der Dienst nicht als Text an
  const antwort = await fetch(TISCH, { method: "POST", body, signal: AbortSignal.timeout?.(8000) });
  if (!antwort.ok) throw new Error(antwort.status);
  const nachricht = await antwort.json().catch(() => null);
  return nachricht && typeof nachricht.id === "string" ? nachricht : { id: "eigen" + inhalt.z, time: Math.floor(inhalt.z / 1000), event: "message", message: body };
}
// Ruft aufnehmen(nachrichten) mit allem auf, was auf dem Kanal liegt und neu dazukommt. Gibt die Funktion zum Nachlesen zurück.
function tischHoeren(aufnehmen) {
  const lesen = async () => {
    try {
      const antwort = await fetch(TISCH + "/json?poll=1&since=all", { cache: "no-store", signal: AbortSignal.timeout?.(6000) });
      if (antwort.ok) aufnehmen((await antwort.text()).split("\n").map(zeile => { try { return JSON.parse(zeile); } catch { return null; } }).filter(Boolean));
    } catch {} // kein Netz: es bleibt beim bekannten Stand
  };
  // Eine stehende Verbindung statt ständigem Nachfragen: Der Dienst erlaubt pro Anschluss nur wenige Anfragen in der Minute.
  let quelle, puffer = [], uhr;
  const verbinden = () => {
    if (!window.EventSource || (quelle && quelle.readyState !== EventSource.CLOSED)) return;
    quelle = new EventSource(TISCH + "/sse?since=all");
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
const frage = new URLSearchParams(location.search);
const k = frage.get("k"), seite = frage.get("p");
// Der Wert aus der Adresse zählt nur, wenn es die Kategorie wirklich gibt.
// „z“ sind die Zuschauer-Karten: Sie liegen auf keinem Becher und stehen deshalb nicht bei den Kategorien.
if (k === "z" ? ZUSCHAUER.karten.length : k && Object.hasOwn(KATEGORIEN, k) && KATEGORIEN[k].karten.length) karteStarten(k);
else if (seite === "turnier") turnierStarten();
else if (seite === "teams") teamsStarten();
else if (seite === "david") davidStarten();
else if (seite === "spielleiter") spielleiterStarten();
else startStarten();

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

// ---------- Startseite ----------
function startStarten() {
  $("s-scan").onclick = scannerOeffnen;
  const proSeite = k => AUFBAU.join("").split(k).length - 1;
  $("rack").append(...AUFBAU.map(reihe => el("div", { class: "reihe" }, ...[...reihe].map(k =>
    el("a", { class: "becher " + k, href: "?k=" + k, "data-k": k, "aria-label": KATEGORIEN[k].name + ": Karte ziehen" },
      el("span", { "aria-hidden": "true" }, KATEGORIEN[k].symbol))))));
  $("legende").append(...Object.entries(KATEGORIEN).map(([k, sorte]) =>
    el("li", { class: k }, el("i", { class: "becher" }), el("span", {}, el("strong", {}, `${sorte.symbol} ${sorte.name}`), `${proSeite(k)} Becher pro Seite. ${sorte.kurz}.`))));

  // Der zuletzt gewählte Becher heißt für den Seitenübergang „karte“: Er wächst zur Karte, und die Karte fliegt in ihn zurück.
  const becherListe = [...document.querySelectorAll("#rack .becher")];
  const merkeBecher = i => {
    becherListe.forEach((b, j) => b.style.viewTransitionName = j === i ? "karte" : "");
    try { sessionStorage.setItem("bierpong-becher", i); } catch {}
  };
  becherListe.forEach((b, i) => b.addEventListener("click", () => merkeBecher(i)));
  const herkunft = new URLSearchParams((window.navigation?.activation?.from?.url ?? document.referrer).split("?")[1] ?? "").get("k");
  if (herkunft) {
    let i = -1;
    try { i = Number(sessionStorage.getItem("bierpong-becher") ?? -1); } catch {}
    if (becherListe[i]?.dataset.k !== herkunft) i = becherListe.findIndex(b => b.dataset.k === herkunft);
    if (i >= 0) becherListe[i].style.viewTransitionName = "karte";
  }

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
    merkeBecher(c.index);
    setTimeout(() => location.href = c.el.href, 560);
  }

  const punkt = e => { const f = feld.getBoundingClientRect(); return { x: e.clientX - f.left, y: e.clientY - f.top, t: e.timeStamp }; };
  ball.addEventListener("pointerdown", e => {
    if (flug) return;
    e.preventDefault();
    try { ball.setPointerCapture(e.pointerId); } catch {} // ohne Fang geht es auch, nur darf der Finger den Ball dann nicht verlieren
    try { ton ??= new (window.AudioContext ?? window.webkitAudioContext)(); ton.resume(); } catch {}
    feld.classList.add("gespielt");
    ball.style.transition = schatten.style.transition = "";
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
  const zuschauer = k === "z", sorte = zuschauer ? ZUSCHAUER : KATEGORIEN[k], key = "bierpong-gesehen-" + k, karte = $("k-karte");
  let gesehen = lies(key), unterwegs = false, aktuell;
  document.body.className = k;
  document.title = sorte.name + " – Davids Bierpong";
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--farbe").trim();
  $("k-symbol").textContent = $("k-symbol2").textContent = sorte.symbol;
  $("k-sorte").textContent = sorte.name;
  const preis = () => kartenText("{3}", runde.stufe); // Überspringen kostet Schlücke, je nach Härtegrad
  const malen = () => {
    zeigeKarte(aktuell[0], kartenText(aktuell[1], runde.stufe));
    $("k-stufe").textContent = runde.stufe === "normal" ? "" : STUFEN[runde.stufe].name;
    $("k-neu").textContent = `Überspringen (kostet ${preis()})`;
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
  // Spieler scannen den nächsten Becher. Zuschauer haben keinen Becher: Sie ziehen fürs nächste Spiel einfach die nächste Karte.
  if (zuschauer) $("k-scan").textContent = "Neue Karte fürs nächste Spiel";
  $("k-scan").onclick = zuschauer ? () => wechseln("") : scannerOeffnen;
  $("k-neu").onclick = () => wechseln(`Übersprungen: Dafür trinkst du ${preis()}.`);
  zeige("karte"); // erst zeigen, dann einpassen: versteckt lässt sich nichts messen
  neueKarte();
}

// ---------- Turnierplan ----------
function turnierStarten() {
  const KEY = "bierpong-turnier", STEMPEL = "bierpong-turnier-stand";
  let t = lies(KEY), gefeiert = null, bereit = false;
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
      if (stempel.z === z) $("t-status").textContent = "Keine Verbindung: Diese Änderung steht gerade nur auf diesem Handy.";
    }
  }
  const rundenName = (r, runden) => ["Finale", "Halbfinale", "Viertelfinale"][runden - 1 - r] ?? "Runde " + (r + 1);
  function baumBauen() {
    const runden = rundenAnzahl(t);
    if (!Number.isInteger(runden) || runden < 1) throw new Error("Speicherstand ungültig");
    const nummer = new Map(t.runde1.flat().filter(name => name !== null).map((name, i) => [name, i]));
    const vorderster = new Map(); // der Knopf jedes Teams in seiner bisher höchsten Runde
    const baum = Array.from({ length: runden }, (_, r) => {
      const runde = el("section", {}, el("h2", {}, rundenName(r, runden)));
      for (let m = 0; m < t.runde1.length >> r; m++) {
        const [a, b] = paarung(t, r, m), gewinner = sieger(t, r, m);
        if (r === 0 && b === null) { runde.append(el("p", { class: "freilos" }, "Freilos für " + a)); continue; }
        const knopf = (name, i) => {
          const platz = `${r}-${m}-${i}`;
          // Geloste Teams heißen „Name (wer drin ist)“: der Name groß, die Mitglieder klein darunter
          const [kopf, mitglieder] = name === null ? ["noch offen", ""] : teamTeile(name);
          const btn = el("button", { type: "button", class: "team", "data-platz": platz, "aria-pressed": name !== null && name === gewinner }, kopf, ...(mitglieder ? [" ", el("span", {}, mitglieder)] : []));
          btn.disabled = a === null || b === null;
          btn.onclick = () => {
            const neu = setzeSieger(t, r, m, name);
            if (neu !== t) { t = neu; merke(KEY, t); teilen(); }
            sanft(() => malen(`[data-platz="${platz}"]`));
          };
          if (name !== null) vorderster.set(name, btn);
          return btn;
        };
        runde.append(el("div", { class: "spiel", role: "group", "aria-label": `${a ?? "noch offen"} gegen ${b ?? "noch offen"}` }, knopf(a, 0), knopf(b, 1)));
      }
      return runde;
    });
    // Gleicher Name vor und nach dem Klick: Der Browser lässt das Team sichtbar in die nächste Runde wandern.
    for (const [name, btn] of vorderster) btn.style.viewTransitionName = "team-" + nummer.get(name);
    return baum;
  }

  function malen(fokus) {
    let baum = null;
    try { baum = t && baumBauen(); } catch { t = null; merke(KEY, null); } // kaputter Speicherstand: von vorn
    $("t-form").hidden = !!baum;
    $("t-plan").hidden = !baum;
    if (!baum) return;
    $("t-baum").replaceChildren(...baum);
    const gesamt = sieger(t, rundenAnzahl(t) - 1, 0);
    $("t-sieger").hidden = !gesamt;
    $("t-sieger").textContent = gesamt ? `🏆 Turniersieger: ${gesamt}` : "";
    if (bereit && gesamt && gesamt !== gefeiert) { ballregen(); brummen([40, 60, 40]); }
    gefeiert = gesamt;
    if (fokus) document.querySelector(fokus)?.focus(); // die Knöpfe wurden neu gebaut, Fokus zurückholen
  }

  $("t-form").onsubmit = e => {
    e.preventDefault();
    const namen = $("t-teams").value.split("\n").map(name => name.trim()).filter(Boolean);
    const doppelt = namen.find((name, i) => namen.indexOf(name) !== i);
    const fehler = namen.length < 2 ? "Trag mindestens zwei Teams ein, eins pro Zeile."
      : doppelt ? `„${doppelt}“ steht zweimal in der Liste. Gib jedem Team einen eigenen Namen.`
      : !gueltigesTurnier(neuesTurnier(namen)) ? "So geht es nicht: höchstens 64 Teams und 80 Zeichen pro Name." : "";
    $("t-fehler").textContent = fehler;
    if (fehler) return;
    t = neuesTurnier(mischen(namen));
    merke(KEY, t);
    teilen();
    malen(".team:not(:disabled)");
  };
  $("t-neu").onclick = () => {
    if (!confirm("Den aktuellen Turnierplan löschen? Das gilt für alle Handys.")) return;
    t = null;
    merke(KEY, null);
    teilen();
    malen();
    $("t-teams").focus();
  };

  // Von „Teams auslosen“ übergeben: aus den gelosten Teams sofort einen Plan machen
  try {
    const uebergabe = JSON.parse(sessionStorage.getItem("bierpong-turnier-neu"));
    sessionStorage.removeItem("bierpong-turnier-neu");
    const neu = Array.isArray(uebergabe) && gueltigesTurnier(neuesTurnier(mischen(uebergabe)));
    if (neu) { t = neu; merke(KEY, t); teilen(); }
  } catch {}
  // Was andere Handys ändern, kommt über den Kanal: neuer als der Stand hier, dann gilt es
  tischHoeren(nachrichten => {
    const neu = turnierStand(nachrichten, Date.now());
    if (!neu || eigene.has(neu.z) || (neu.zeit === stempel.zeit && neu.z === stempel.z) || neuereRunde(stempel, neu) !== neu) return;
    t = neu.t;
    merke(KEY, t);
    merke(STEMPEL, stempel = { zeit: neu.zeit, z: neu.z });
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

// ---------- Teams auslosen: Alle tragen sich ein, ein Handy lost für alle ----------
function teamsStarten() {
  const KEY = "bierpong-teams", start = Date.now();
  const bekannt = new Map(); // alles, was dieses Handy vom Kanal kennt, nach Nachrichtennummer
  let stand = teamsStand([], 0), groesse = 2, beschaeftigt = false;
  const merken = nachricht => nachricht && typeof nachricht.id === "string" && !bekannt.has(nachricht.id) && tischEreignis(nachricht, Date.now()) && !!bekannt.set(nachricht.id, nachricht);
  function aufnehmen(nachrichten) {
    if (!nachrichten.map(merken).some(Boolean)) return;
    // Für den nächsten Aufruf und für ohne Netz. Turnierpläne sind groß und gehören nicht hierher.
    merke(KEY, [...bekannt.values()].filter(n => tischEreignis(n, Date.now())?.art !== "turnier").slice(-400));
    malen();
  }

  const groessen = [2, 3].map(g => {
    const knopf = el("button", { type: "button", class: "team" }, g + "er");
    knopf.onclick = () => { groesse = g; malen(); };
    return knopf;
  });
  $("m-groesse").append(...groessen);

  function chip(name) {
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
  function malen() {
    const vorher = JSON.stringify(stand.teams);
    stand = teamsStand([...bekannt.values()], Date.now());
    const zeichnen = () => {
      const { namen, teams, geaendert } = stand, imTeam = new Set((teams ?? []).flat().map(name => name.toLowerCase()));
      const rest = namen.filter(name => !imTeam.has(name.toLowerCase()));
      $("m-titel").textContent = teams ? "Teams" : !namen.length ? "Noch niemand dabei" : namen.length === 1 ? "1 ist dabei" : namen.length + " sind dabei";
      $("m-teams").replaceChildren(...(teams ?? []).map((team, i) => el("section", { class: "mannschaft" }, el("h3", {}, stand.teamnamen[i]), el("ul", { class: "spieler" }, ...team.map(chip)))));
      $("m-rest-titel").hidden = !teams || !rest.length;
      $("m-liste").replaceChildren(...rest.map(chip));
      groessen.forEach((knopf, i) => knopf.setAttribute("aria-pressed", i + 2 === groesse));
      $("m-hinweis").textContent = teams && geaendert ? "Seit der Auslosung hat sich die Liste geändert. Lose neu aus, damit die Teams wieder stimmen."
        : namen.length < 2 ? "Zum Auslosen braucht es mindestens zwei Namen."
        : teams ? "" : `${namen.length} Namen ergeben ${teamAnzahl(namen.length, groesse)} Teams.`;
      $("m-los").textContent = teams ? "Neu auslosen" : "Teams auslosen";
      $("m-los").className = teams ? "knopf leise" : "knopf"; // nach der Auslosung ist das Turnier der nächste Schritt
      $("m-los").disabled = namen.length < 2 || beschaeftigt;
      $("m-turnier").hidden = !teams;
      $("m-turnier").disabled = beschaeftigt;
      $("m-leeren").hidden = !namen.length && !teams;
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
      $(meldung).textContent = "Das hat nicht geklappt, nichts geändert. Prüf die Verbindung und versuch es noch einmal.";
    }
    beschaeftigt = false;
    malen();
    return geschafft;
  }

  $("m-form").onsubmit = async e => {
    e.preventDefault();
    const name = gueltigerName($("m-name").value);
    const fehler = !name ? "Trag einen Namen ein."
      : stand.namen.some(n => n.toLowerCase() === name.toLowerCase()) ? `„${name}“ steht schon auf der Liste. Nimm einen anderen Namen.`
      : stand.namen.length >= SPIELER_MAX ? `Die Liste ist voll: Mehr als ${SPIELER_MAX} Namen gehen nicht.` : "";
    $("m-fehler").textContent = fehler;
    if (!fehler && await senden({ art: "dabei", name }, "m-fehler")) $("m-name").value = "";
  };
  $("m-los").onclick = async () => {
    if (stand.teams && !confirm("Neu auslosen? Die jetzigen Teams gelten dann nicht mehr.")) return;
    $("m-los").disabled = true;
    await lesen(); // erst nachsehen, ob sich gerade noch jemand eingetragen hat
    const teams = stand.namen.length < 2 ? [] : losen(stand.namen, groesse);
    // Jedes Team bekommt einen gewürfelten Namen aus karten.js. Er steht in der Nachricht, damit alle Handys denselben zeigen.
    if (!teams.length || !await senden({ art: "los", teams, namen: mischen(TEAMNAMEN).slice(0, teams.length) })) return malen();
    $("m-titel").focus({ preventScroll: true });
    $("m-titel").scrollIntoView({ block: "start", behavior: ruhig ? "auto" : "smooth" });
  };
  $("m-turnier").onclick = () => {
    if (!stand.teams) return;
    const laeuft = lies("bierpong-turnier") || turnierStand([...bekannt.values()], Date.now())?.t;
    if (laeuft && !confirm("Es gibt schon einen Turnierplan. Durch einen neuen ersetzen? Das gilt für alle Handys.")) return;
    try {
      sessionStorage.setItem("bierpong-turnier-neu", JSON.stringify(stand.teams.map((team, i) => teamName(stand.teamnamen[i], team)))); // die Turnierseite macht daraus den Plan
      location.href = "?p=turnier";
    } catch {
      $("m-status").textContent = "Das geht in diesem Browserfenster nicht. Trag die Teams im Turnierplan von Hand ein.";
    }
  };
  $("m-leeren").onclick = () => confirm("Alle Namen und Teams löschen? Das gilt für alle Handys.") && senden({ art: "leer" });

  const gespeichert = lies(KEY);
  if (Array.isArray(gespeichert)) gespeichert.forEach(merken);
  document.title = "Teams auslosen – Davids Bierpong";
  zeige("teams");
  malen();
  const lesen = tischHoeren(aufnehmen);
}

// ---------- Spielleiter: stellt den Härtegrad der Runde für alle um ----------
function spielleiterStarten() {
  // Jedes Handy würfelt sich eine Kennung. So weiß die Seite, ob dieses Handy der Spielleiter ist oder ein anderes.
  let ich = lies("bierpong-ich");
  if (typeof ich !== "string" || !/^[a-z0-9]{8,40}$/.test(ich)) merke("bierpong-ich", ich = crypto.randomUUID().replaceAll("-", ""));
  let beschaeftigt = false;

  function malen() {
    const meine = runde.leiter === ich, frei = !runde.leiter;
    $("l-rolle").textContent = meine ? "Du bist Spielleiter dieser Runde. Tipp auf die Stufe, die für alle gelten soll."
      : frei ? "Diese Runde hat noch keinen Spielleiter." : "Diese Runde hat schon einen Spielleiter. Nur er stellt um.";
    $("l-stufen").replaceChildren(...Object.entries(STUFEN).map(([id, s]) => {
      const knopf = el("button", { type: "button", class: "team", "aria-pressed": id === runde.stufe }, el("strong", {}, s.name), el("span", {}, s.kurz));
      knopf.disabled = !meine || beschaeftigt;
      knopf.onclick = () => id !== runde.stufe && senden(id, ich);
      return knopf;
    }));
    const knopf = $("l-knopf");
    knopf.textContent = meine ? "Runde beenden" : frei ? "Spielleiter werden" : "Spielleiter übernehmen";
    knopf.className = frei ? "knopf" : "knopf leise";
    knopf.disabled = beschaeftigt;
    knopf.onclick = () => meine ? senden("normal", "") : senden(runde.stufe, ich); // beenden heißt: normal und kein Spielleiter mehr
  }
  async function senden(stufe, leiter) {
    beschaeftigt = true;
    malen();
    $("l-status").textContent = "";
    try {
      const z = Date.now();
      const antwort = await fetch(RUNDE, { method: "POST", body: JSON.stringify({ stufe, leiter, z }) });
      if (!antwort.ok) throw antwort.status;
      const { time } = await antwort.json().catch(() => ({}));
      const zeit = Number.isFinite(time) ? time : Math.floor(z / 1000);
      // Gilt sofort. Nachlesen wäre falsch: Der Dienst zeigt die eigene Nachricht oft erst Sekunden später.
      merke("bierpong-runde", runde = gueltigeRunde({ stufe, leiter, bis: zeit * 1000 + RUNDEN_DAUER, zeit, z }, Date.now()));
    } catch {
      $("l-status").textContent = "Das hat nicht geklappt, nichts geändert. Prüf die Verbindung und tipp noch einmal.";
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
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && nachsehen()); // jemand anderes kann übernommen haben
}

// ---------- Widmung ----------
function davidStarten() {
  document.title = "Alles Gute, David";
  zeige("david");
  setTimeout(ballregen, 900); // wenn der Ball gelandet ist
}
