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
// Eine frühere Fassung hat den Admin-Schlüssel dauerhaft gespeichert. Diese Kopie wird bei jedem Aufruf gelöscht.
try { localStorage.removeItem("bierpong-admin"); } catch {}
const zeige = id => document.querySelectorAll("main").forEach(m => m.hidden = m.id !== id);
const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
const brummen = ms => { try { navigator.vibrate?.(ms); } catch {} };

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

// ---------- Härtegrad: für alle Handys gleich, umgestellt wird auf der Admin-Seite ----------
// Er liegt als kleine Datei in einem zweiten Repository. Ist sie nicht erreichbar, gilt der zuletzt bekannte Stand.
// Unter dieser Adresse veröffentlicht das Repository nur einen der drei erlaubten Werte, nichts anderes.
const EINSTELLUNG = "/bierpong-einstellung/einstellung.json";
let stufe = gueltigeStufe(lies("bierpong-stufe"));
async function holeStufe() {
  // Kurz nach dem Umstellen kennt das Admin-Handy den neuen Stand schon, die Datei im Netz noch nicht.
  if (Date.now() < (Number(lies("bierpong-stufe-fest")) || 0)) return;
  try {
    // Die Zahl in der Adresse wechselt alle 20 Sekunden, damit kein Zwischenspeicher einen alten Stand liefert.
    const antwort = await fetch(`${EINSTELLUNG}?${Math.floor(Date.now() / 20000)}`, { cache: "no-store", signal: AbortSignal.timeout?.(4000) });
    const neu = antwort.ok && (await antwort.json()).stufe;
    if (neu === gueltigeStufe(neu)) merke("bierpong-stufe", stufe = neu); // Unbekanntes ändert nichts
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

// ---------- Welche Seite? ----------
const frage = new URLSearchParams(location.search);
const k = frage.get("k"), seite = frage.get("p");
// Der Wert aus der Adresse zählt nur, wenn es die Kategorie wirklich gibt.
if (k && Object.hasOwn(KATEGORIEN, k) && KATEGORIEN[k].karten.length) karteStarten(k);
else if (seite === "turnier") turnierStarten();
else if (seite === "david") davidStarten();
else if (seite === "admin") adminStarten();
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
  const sorte = KATEGORIEN[k], key = "bierpong-gesehen-" + k, karte = $("k-karte");
  let gesehen = lies(key), unterwegs = false, aktuell;
  document.body.className = k;
  document.title = sorte.name + " – Davids Bierpong";
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--farbe").trim();
  $("k-symbol").textContent = $("k-symbol2").textContent = sorte.symbol;
  $("k-sorte").textContent = sorte.name;
  const preis = () => kartenText("{3}", stufe); // Überspringen kostet Schlücke, je nach Härtegrad
  const malen = () => {
    zeigeKarte(aktuell[0], kartenText(aktuell[1], stufe));
    $("k-stufe").textContent = stufe === "normal" ? "" : STUFEN[stufe].name;
    $("k-neu").textContent = `Überspringen (kostet ${preis()})`;
  };
  const neueKarte = () => {
    const zug = zieheKarte(sorte.karten.length, Array.isArray(gesehen) ? gesehen : []);
    gesehen = zug.gesehen;
    merke(key, gesehen);
    aktuell = sorte.karten[zug.index];
    malen();
    // Hat der Admin inzwischen umgestellt, ändern sich die Zahlen auf der offenen Karte.
    const vorher = stufe;
    holeStufe().then(() => stufe !== vorher && malen());
  };
  $("k-scan").onclick = scannerOeffnen;
  $("k-neu").onclick = () => {
    if (unterwegs) return;
    brummen(10);
    const kosten = preis(), ueberspringen = () => { neueKarte(); $("k-hinweis").textContent = `Übersprungen: Dafür trinkst du ${kosten}.`; };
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
  zeige("karte"); // erst zeigen, dann einpassen: versteckt lässt sich nichts messen
  neueKarte();
}

// ---------- Turnierplan ----------
function turnierStarten() {
  const KEY = "bierpong-turnier";
  let t = lies(KEY), gefeiert = null, bereit = false;
  const rundenName = (r, runden) => ["Finale", "Halbfinale", "Viertelfinale"][runden - 1 - r] ?? "Runde " + (r + 1);
  const sanft = aendern => {
    if (!document.startViewTransition || ruhig) return aendern();
    document.startViewTransition(aendern).ready.catch(() => {}); // lässt der Browser den Übergang aus, ist der Plan trotzdem aktuell
  };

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
          const btn = el("button", { type: "button", class: "team", "data-platz": platz, "aria-pressed": name !== null && name === gewinner }, name ?? "noch offen");
          btn.disabled = a === null || b === null;
          btn.onclick = () => { t = setzeSieger(t, r, m, name); merke(KEY, t); sanft(() => malen(`[data-platz="${platz}"]`)); };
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
      : doppelt ? `„${doppelt}“ steht zweimal in der Liste. Gib jedem Team einen eigenen Namen.` : "";
    $("t-fehler").textContent = fehler;
    if (fehler) return;
    t = neuesTurnier(mischen(namen));
    merke(KEY, t);
    malen(".team:not(:disabled)");
  };
  $("t-neu").onclick = () => {
    if (!confirm("Den aktuellen Turnierplan löschen?")) return;
    t = null;
    merke(KEY, null);
    malen();
    $("t-teams").focus();
  };

  // Der Plan liegt oft offen auf dem Tisch: Bildschirm anlassen, solange die Seite sichtbar ist.
  const wachBleiben = () => navigator.wakeLock?.request("screen").catch(() => {});
  wachBleiben();
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && wachBleiben());

  document.title = "Turnierplan – Davids Bierpong";
  malen();
  bereit = true;
  zeige("turnier");
}

// ---------- Admin: Härtegrad für alle umstellen ----------
function adminStarten() {
  const API = "https://api.github.com/repos/Flexi-blip/bierpong-einstellung/contents/einstellung.json";
  const ABSENDER = { name: "Bierpong", email: "73967827+Flexi-blip@users.noreply.github.com" }; // steht in der Änderungsliste des Repositorys
  // Der Schlüssel steckt im Admin-Code hinter dem #. Er verschwindet aus der Adresse und gilt nur, solange dieser Tab offen ist:
  // Wer umstellen will, braucht den Admin-Code in der Hand. Dauerhaft bleibt er auf keinem Handy.
  let schluessel = /^#github_pat_\w+$/.test(location.hash) ? location.hash.slice(1) : null;
  try {
    if (schluessel) sessionStorage.setItem("bierpong-admin", schluessel);
    schluessel ??= sessionStorage.getItem("bierpong-admin");
  } catch {} // ohne Speicher gilt er bis zum nächsten Laden der Seite
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  // Ist die Seite schon offen, wenn jemand den Admin-Code scannt, ändert sich nur der Teil hinter dem #: dann neu laden.
  addEventListener("hashchange", () => location.reload());
  const abgelehnt = fehler => [401, 403, 404].includes(fehler);
  const status = text => $("a-status").textContent = text;
  let beschaeftigt = false;
  const github = (methode, daten) => fetch(API, {
    method: methode,
    cache: "no-store",
    headers: { Authorization: "Bearer " + schluessel, Accept: "application/vnd.github+json" },
    body: daten && JSON.stringify(daten),
  }).then(antwort => antwort.ok ? antwort.json() : Promise.reject(antwort.status));

  function malen() {
    $("a-stufen").replaceChildren(...Object.entries(STUFEN).map(([id, s]) => {
      const knopf = el("button", { type: "button", class: "team", "aria-pressed": id === stufe }, el("strong", {}, s.name), el("span", {}, s.kurz));
      knopf.disabled = !schluessel || beschaeftigt;
      knopf.onclick = () => setzen(id);
      return knopf;
    }));
  }
  async function setzen(neu) {
    if (neu === stufe) return;
    beschaeftigt = true;
    malen();
    status("Speichere …");
    try {
      const { sha } = await github("GET"); // frisch holen, falls ein anderes Admin-Handy dazwischen umgestellt hat
      await github("PUT", { message: "Härtegrad: " + neu, content: btoa(JSON.stringify({ stufe: neu }) + "\n"), sha, author: ABSENDER, committer: ABSENDER });
      merke("bierpong-stufe", stufe = neu);
      merke("bierpong-stufe-fest", Date.now() + 120000);
      status(`${STUFEN[neu].name} ist gespeichert. Es dauert etwa eine halbe Minute, bis alle Handys damit ziehen.`);
    } catch (fehler) {
      status(abgelehnt(fehler) ? "Der Admin-Code gilt nicht mehr. Nichts geändert." : "Das hat nicht geklappt, nichts geändert. Prüf die Verbindung und tipp noch einmal.");
    }
    beschaeftigt = false;
    malen();
    document.querySelector('#a-stufen [aria-pressed="true"]')?.focus(); // die Knöpfe wurden neu gebaut
  }

  document.title = "Härtegrad – Davids Bierpong";
  zeige("admin");
  malen();
  if (!schluessel) {
    status("Zum Umstellen brauchst du den Admin-Code. Scanne ihn mit diesem Handy.");
    holeStufe().then(malen);
    return;
  }
  status("Lade den aktuellen Stand …");
  github("GET").then(datei => {
    const wert = JSON.parse(atob(datei.content.replace(/\s/g, ""))).stufe;
    if (wert === gueltigeStufe(wert)) merke("bierpong-stufe", stufe = wert);
    status("Tipp auf die Stufe, die ab jetzt für alle gelten soll.");
  }).catch(fehler => status(abgelehnt(fehler) ? "Der Admin-Code gilt nicht mehr." : "Keine Verbindung. Markiert ist der zuletzt bekannte Stand."))
    .finally(malen);
}

// ---------- Widmung ----------
function davidStarten() {
  document.title = "Alles Gute, David";
  zeige("david");
  setTimeout(ballregen, 900); // wenn der Ball gelandet ist
}
