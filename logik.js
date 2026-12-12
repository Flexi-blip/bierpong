// Spiellogik ohne Oberfläche. Wird von index.html und von test.js benutzt.

// Zieht eine Karte, die auf diesem Handy noch nicht dran war.
// Ist der Stapel durch, wird neu gemischt, ohne die letzte Karte direkt zu wiederholen.
function zieheKarte(anzahl, gesehen, zufall = Math.random) {
  const alle = [...Array(anzahl).keys()];
  let offen = alle.filter(i => !gesehen.includes(i));
  if (!offen.length) {
    const letzte = gesehen[gesehen.length - 1];
    offen = alle.filter(i => anzahl === 1 || i !== letzte);
    gesehen = [];
  }
  const index = offen[Math.floor(zufall() * offen.length)];
  return { index, gesehen: [...gesehen, index] };
}

function mischen(liste, zufall = Math.random) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Mischt, welche Sorte an welcher Stelle im Dreieck steht. Der Königsbecher bleibt, wo er ist.
function mischeAufbau(aufbau, zufall = Math.random) {
  const frei = mischen([...aufbau.join("")].filter(k => k !== "k"), zufall);
  return aufbau.map(reihe => [...reihe].map(k => k === "k" ? k : frei.pop()).join(""));
}
// Ein gemerkter Aufbau gilt nur, wenn er dieselben Becher auf dieselben Plätze verteilt und der König nicht gewandert ist.
function gueltigerAufbau(wert, aufbau) {
  const alle = reihen => [...reihen.join("")].sort().join("");
  return Array.isArray(wert) && wert.length === aufbau.length && wert.every((reihe, i) => typeof reihe === "string" && reihe.length === aufbau[i].length && [...reihe].every((k, j) => (k === "k") === (aufbau[i][j] === "k")))
    && alle(wert) === alle(aufbau) ? wert : null;
}

// K.-o.-Turnier. Fehlen Teams bis zur nächsten Zweierpotenz, gibt es Freilose (null).
// Die Paarung vorn-gegen-hinten sorgt dafür, dass nie zwei Freilose aufeinandertreffen.
function neuesTurnier(teams) {
  const groesse = 2 ** Math.ceil(Math.log2(teams.length));
  const plaetze = [...teams, ...Array(groesse - teams.length).fill(null)];
  const runde1 = [];
  for (let i = 0; i < groesse / 2; i++) runde1.push([plaetze[i], plaetze[groesse - 1 - i]]);
  return { runde1, tipps: {} }; // tipps["runde-spiel"] = Name des Siegers
}

const rundenAnzahl = t => Math.log2(t.runde1.length) + 1;

// Wer in Runde r, Spiel m gegeneinander antritt. null = steht noch nicht fest (oder Freilos in Runde 0).
function paarung(t, r, m) {
  return r === 0 ? t.runde1[m] : [sieger(t, r - 1, 2 * m), sieger(t, r - 1, 2 * m + 1)];
}

function sieger(t, r, m) {
  const [a, b] = paarung(t, r, m);
  if (r === 0 && b === null) return a; // Freilos
  const tipp = t.tipps[r + "-" + m];
  return a !== null && b !== null && (tipp === a || tipp === b) ? tipp : null;
}

// Für den Baum: Kommt in Runde r bei Spiel m von oben und von unten ein Spiel an? Ein Freilos ist kein Spiel.
const zufluss = (t, r, m) => [0, 1].map(i => r > 1 || (r === 1 && t.runde1[2 * m + i][1] !== null));

function setzeSieger(t, r, m, name) {
  if (t.tipps[r + "-" + m] === name) return t;
  const tipps = { ...t.tipps, [r + "-" + m]: name };
  // Alle Folgespiele auf dem Weg zum Finale hingen vom alten Ergebnis ab und verfallen.
  for (let rr = r + 1, mm = m >> 1; rr < rundenAnzahl(t); rr++, mm >>= 1) delete tipps[rr + "-" + mm];
  return { ...t, tipps };
}

// --- Härtegrad: Schluckzahlen stehen in den Kartentexten als {2} und werden je nach Stufe umgerechnet.
const STUFEN = {
  entspannt: { name: "Entspannt", kurz: "halbe Schlücke", faktor: 0.5 },
  normal: { name: "Normal", kurz: "Schlücke wie auf der Karte", faktor: 1 },
  eskalativ: { name: "Eskalativ", kurz: "doppelte Schlücke", faktor: 2 },
};
// Die Stufe kommt aus dem Netz oder aus dem Speicher des Handys: Unbekanntes zählt als normal.
const gueltigeStufe = wert => typeof wert === "string" && Object.hasOwn(STUFEN, wert) ? wert : "normal";
// So viele Schlücke sind es beim Härtegrad der Runde. Aufrunden: aus 3 Schlücken werden entspannt 2, nie 0.
const schluckZahl = (zahl, stufe) => Math.max(1, Math.ceil(zahl * STUFEN[gueltigeStufe(stufe)].faktor));
function kartenText(text, stufe) {
  return text.replace(/\{(\d+)\}/g, (_, zahl) => { const n = schluckZahl(zahl, stufe); return n === 1 ? "einen Schluck" : n + " Schlücke"; });
}

// --- Runde: Der Spielleiter stellt den Härtegrad für alle ein. Der Stand kommt aus dem Netz oder aus dem Speicher des Handys.
// --- Lobby: Jede Runde spielt in ihrer eigenen. Wer den Code hat, ist dabei (Felix am 11.12.2026).
// Sechs Zeichen ohne die verwechselbaren 0/O und 1/I/L, damit man ihn auch abtippen kann.
const LOBBY_ZEICHEN = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", LOBBY_LAENGE = 6;
function gueltigeLobby(wert) {
  const code = typeof wert === "string" ? wert.trim().toUpperCase() : "";
  return code.length === LOBBY_LAENGE && [...code].every(z => LOBBY_ZEICHEN.includes(z)) ? code : "";
}
function neueLobby(zufall = Math.random) {
  return Array.from({ length: LOBBY_LAENGE }, () => LOBBY_ZEICHEN[Math.floor(zufall() * LOBBY_ZEICHEN.length)]).join("");
}
// Der Lobby-Code aus einem gescannten Link (?l=…), sonst "". Die Sticker tragen ihn zusätzlich zur Kategorie.
function lobbyAusCode(text) {
  try {
    const adresse = new URL(text);
    return /^https?:$/.test(adresse.protocol) ? gueltigeLobby(adresse.searchParams.get("l")) : "";
  } catch { return ""; } // kein Link
}
// Ein QR-Code als SVG. qrcode ist die Bibliothek aus fremd/qrcode.js. Der weiße Rand von 4 Modulen gehört zum Standard.
// Der Spielleiter-Sticker ist ein Lobby-Link auf die Spielleiter-Seite. Wer ihn scannt, leitet die Lobby.
function leiterAusCode(text) {
  try { return new URL(text).searchParams.get("p") === "spielleiter" ? lobbyAusCode(text) : ""; } catch { return ""; }
}
function qrBild(text, qrcode, korrektur = "Q") {
  const qr = qrcode(0, korrektur);
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount(), rand = 4;
  let pfad = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) pfad += `M${x + rand} ${y + rand}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * rand} ${n + 2 * rand}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${pfad}"/></svg>`;
}

const RUNDEN_DAUER = 12 * 3600 * 1000; // so lange gilt die letzte Einstellung, danach ist wieder alles normal
// Nur bekannte Stufen, nur bis zum Ablauf. Alles andere zählt als „keine Runde“.
// zeit (Sekunden beim Dienst) und z (Uhr des Absenders) sagen, welche Einstellung die neuere ist.
function gueltigeRunde(wert, jetzt) {
  if (!wert || typeof wert !== "object" || !(wert.bis > jetzt)) return { stufe: "normal", leiter: "", bis: 0, zeit: 0, z: 0 };
  const leiter = typeof wert.leiter === "string" && /^[a-z0-9]{8,40}$/.test(wert.leiter) ? wert.leiter : "";
  const zahl = x => Number.isFinite(x) ? x : 0;
  return { stufe: gueltigeStufe(wert.stufe), leiter, bis: Math.min(wert.bis, jetzt + RUNDEN_DAUER), zeit: zahl(wert.zeit), z: zahl(wert.z) };
}
// Der Dienst liefert Nachrichten derselben Sekunde durcheinander und frische erst Sekunden später (gemessen).
// Deshalb zählt nie die Reihenfolge der Zeilen: Bei Gleichstand gewinnt b, also das frisch Gelesene.
function neuereRunde(a, b) {
  return b.zeit > a.zeit || (b.zeit === a.zeit && b.z >= a.z) ? b : a;
}
function rundeAusAntwort(text, jetzt) {
  let stand = gueltigeRunde(null, jetzt);
  for (const zeile of text.split("\n")) {
    try {
      const nachricht = JSON.parse(zeile), inhalt = JSON.parse(nachricht.message);
      if (nachricht.event !== "message" || inhalt.stufe !== gueltigeStufe(inhalt.stufe)) continue;
      stand = neuereRunde(stand, gueltigeRunde({ stufe: inhalt.stufe, leiter: inhalt.leiter, bis: nachricht.time * 1000 + RUNDEN_DAUER, zeit: nachricht.time, z: inhalt.z }, jetzt));
    } catch {} // fremde oder kaputte Zeile: überspringen
  }
  return stand;
}

// ---------- Anmeldung, Teams und der geteilte Turnierplan ----------
// Jede Anmeldung ist eine eigene Nachricht beim Dienst, damit zwei Handys gleichzeitig eintragen können, ohne sich zu überschreiben.
// Der Stand ergibt sich aus allen Nachrichten der letzten zwölf Stunden. Was von dort kommt, kann jeder geschrieben haben: alles wird geprüft.
const NAME_LAENGE = 16, TEAMNAME_LAENGE = 20, SPIELER_MAX = 40;
function gueltigerName(wert, laenge = NAME_LAENGE) {
  if (typeof wert !== "string") return "";
  // Steuerzeichen und unsichtbare Richtungszeichen raus, Leerraum zusammenfassen, nach Zeichen kürzen (nicht mitten im Emoji)
  return [...wert.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, laenge).join("").trim();
}
const eindeutig = namen => new Set(namen.map(name => name.toLowerCase())).size === namen.length;

const PLAN_KENNUNG = /^[a-z0-9]{1,12}$/, SPIEL_PLATZ = /^\d-\d{1,2}$/, EINSATZ_MAX = 5, WETTER_MAX = 8;
function gueltigesTurnier(wert) {
  const name = x => typeof x === "string" && x.length >= 1 && x.length <= 80;
  if (!wert || typeof wert !== "object" || !Array.isArray(wert.runde1) || ![1, 2, 4, 8, 16, 32].includes(wert.runde1.length)) return null;
  if (!wert.runde1.every(paar => Array.isArray(paar) && paar.length === 2 && name(paar[0]) && (paar[1] === null || name(paar[1])))) return null;
  const teams = wert.runde1.flat().filter(x => x !== null);
  if (teams.length < 2 || new Set(teams).size !== teams.length) return null;
  const tipps = wert.tipps && typeof wert.tipps === "object" ? wert.tipps : {};
  const plan = { runde1: wert.runde1.map(paar => [...paar]), tipps: Object.fromEntries(Object.entries(tipps).filter(([platz, sieger]) => /^\d-\d{1,2}$/.test(platz) && name(sieger))) };
  // Die Kennung würfelt das Handy, das den Plan anlegt. An ihr hängen die Siegerwetten: Ein neuer Plan erbt keine alten Wetten.
  return typeof wert.id === "string" && PLAN_KENNUNG.test(wert.id) ? { ...plan, id: wert.id } : plan;
}

// Eine Nachricht des Dienstes wird zu einem Ereignis oder zu null (fremd, kaputt, abgelaufen).
function tischEreignis(nachricht, jetzt) {
  try {
    if (!nachricht || nachricht.event !== "message" || typeof nachricht.id !== "string" || !Number.isFinite(nachricht.time) || !(nachricht.time * 1000 + RUNDEN_DAUER > jetzt)) return null;
    const inhalt = JSON.parse(nachricht.message), kopf = { art: inhalt.art, zeit: nachricht.time, z: Number.isFinite(inhalt.z) ? inhalt.z : 0 };
    // „treffer“: Ein Becher wurde gescannt. Die Zeit des Dienstes zählt, s ist die Tischseite des Bechers (leer bei Stickern ohne Seite),
    // k seine Sorte (leer bei Scans einer älteren Fassung der Seite).
    // „wetten-neu“: Der Spielleiter setzt die Wetten zurück.
    if (inhalt.art === "treffer") return { ...kopf, s: gueltigeSeite(inhalt.s), k: gueltigeSorte(inhalt.k) };
    if (inhalt.art === "leer" || inhalt.art === "wetten-neu") return kopf;
    if (inhalt.art === "dabei" || inhalt.art === "raus") {
      const name = gueltigerName(inhalt.name);
      return name ? { ...kopf, name } : null;
    }
    if (inhalt.art === "los" && Array.isArray(inhalt.teams) && inhalt.teams.length >= 2 && inhalt.teams.length <= SPIELER_MAX) {
      const teams = inhalt.teams.map(team => Array.isArray(team) ? team.map(name => gueltigerName(name)).filter(Boolean) : []);
      if (!teams.every(team => team.length >= 1 && team.length <= 4) || teams.flat().length > SPIELER_MAX || !eindeutig(teams.flat())) return null;
      // Die Teamnamen hat das losende Handy gewürfelt. Fehlt einer oder taugt die Liste nicht, heißt das Team einfach „Team 3“.
      const namen = Array.isArray(inhalt.namen) ? inhalt.namen.map(name => gueltigerName(name, TEAMNAME_LAENGE)) : [];
      const brauchbar = namen.length === teams.length && namen.every(Boolean) && eindeutig(namen);
      return { ...kopf, teams, teamnamen: teams.map((_, i) => brauchbar ? namen[i] : "Team " + (i + 1)) };
    }
    if (inhalt.art === "turnier") {
      const t = inhalt.t === null ? null : gueltigesTurnier(inhalt.t); // null heißt: Der Plan wurde gelöscht
      return inhalt.t === null || t ? { ...kopf, t } : null;
    }
    if (inhalt.art === "wette") {
      const name = gueltigerName(inhalt.name), w = inhalt.wette;
      if (!name) return null;
      // Jede Meldung trägt die Punkte aus den Treffer-Wetten. Eine Siegerwette ist nur dabei, wenn alles an ihr stimmt.
      const wette = w && typeof w === "object" && [w.plan, w.spiel, w.team].every(x => typeof x === "string") && PLAN_KENNUNG.test(w.plan) && SPIEL_PLATZ.test(w.spiel) && w.team.length >= 1 && w.team.length <= 80
        && Number.isInteger(w.einsatz) && w.einsatz >= 1 && w.einsatz <= EINSATZ_MAX ? { plan: w.plan, spiel: w.spiel, team: w.team, einsatz: w.einsatz } : null;
      return { ...kopf, name, wurf: Number.isInteger(inhalt.wurf) && inhalt.wurf >= 0 && inhalt.wurf <= 99999 ? inhalt.wurf : 0, wette };
    }
  } catch {} // kein JSON
  return null;
}

// Wer ist dabei, und welche Teams wurden zuletzt gelost? Pro Name zählt das neueste Ereignis, „leer“ wischt alles davor weg.
function teamsStand(nachrichten, jetzt) {
  const ereignisse = nachrichten.map(n => tischEreignis(n, jetzt)).filter(e => e && ["leer", "dabei", "raus", "los"].includes(e.art)).sort((a, b) => a.zeit - b.zeit || a.z - b.z);
  const dabei = new Map(); // klein geschriebener Name → Name, in der Reihenfolge der Anmeldung
  let teams = null, teamnamen = null;
  for (const e of ereignisse) {
    if (e.art === "leer") { dabei.clear(); teams = teamnamen = null; }
    else if (e.art === "los") ({ teams, teamnamen } = e);
    else if (e.art === "raus") dabei.delete(e.name.toLowerCase());
    else if (!dabei.has(e.name.toLowerCase()) && dabei.size < SPIELER_MAX) dabei.set(e.name.toLowerCase(), e.name);
  }
  const imTeam = new Set((teams ?? []).flat().map(name => name.toLowerCase()));
  // geaendert: Nach der Auslosung ist jemand dazugekommen oder gegangen
  return { namen: [...dabei.values()], teams, teamnamen, geaendert: !!teams && (imTeam.size !== dabei.size || [...dabei.keys()].some(name => !imTeam.has(name))) };
}

// Der neueste geteilte Turnierplan oder null, wenn keiner auf dem Kanal liegt.
function turnierStand(nachrichten, jetzt) {
  let stand = null;
  for (const n of nachrichten) {
    const e = tischEreignis(n, jetzt);
    if (e && e.art === "turnier" && (!stand || neuereRunde(stand, e) === e)) stand = e;
  }
  return stand;
}

// --- Wettbüro. Treffer-Wette: Fällt in den nächsten Minuten ein Becher? Sie läuft auf Zeit und rechnet von selbst ab:
// Als Treffer zählt jeder gescannte Becher. Niemand muss nach einem Wurf etwas antippen (Felix am 11.12.2026).
// Je kürzer die Zeit, desto mehr bringt „ein Becher fällt“. Je länger, desto mehr bringt „keiner fällt“.
const WETT_ZEITEN = { // Minuten → [Punkte, Schlücke zum Verteilen]
  1: { ja: [5, 3], nein: [2, 1] },
  2: { ja: [3, 2], nein: [4, 2] },
  5: { ja: [1, 1], nein: [8, 4] },
};
const WETT_VORLAUF = 7000; // so viele ms nach dem Setzen zählt noch kein Scan: Sonst setzt jeder auf den Treffer, den er gerade gesehen hat
const WETT_KARENZ = 10000;  // so lange nach Ablauf kann ein Scan noch verspätet ankommen. Erst danach steht fest: kein Treffer
// Jeder Gewinn verlängert die Serie. Nach 3 Gewinnen in Folge zählt der nächste doppelt, nach 6 dreifach. Eine verlorene Wette löscht die Serie.
const serienFach = serie => serie >= 6 ? 3 : serie >= 3 ? 2 : 1;
// wetten = [{ t, minuten, ja }] in der Reihenfolge des Setzens (t in ms, ja = „ein Becher fällt“), treffer = Zeiten gescannter Becher in ms,
// basis = mitgebrachte Punkte. Zu jeder Wette kommt heraus, wie sie ausging: aus ist true (gewonnen), false (verloren) oder null (läuft noch).
// Gespeichert werden nur Wetten und Treffer, nie das Ergebnis: Kommt ein Scan verspätet an, stimmt die Abrechnung beim nächsten Rechnen trotzdem.
function wurfStand(wetten, treffer, jetzt, basis = 0) {
  let punkte = basis, serie = 0;
  const liste = wetten.map((w, i) => {
    const ab = w.t + WETT_VORLAUF, bis = ab + w.minuten * 60000, fach = serienFach(serie);
    const [gewinn, schluecke] = WETT_ZEITEN[w.minuten][w.ja ? "ja" : "nein"];
    // Ein Scan im Zeitfenster entscheidet sofort. Ohne Scan ist erst nach Ablauf und Karenz Schluss.
    // Nur die letzte Wette kann noch laufen: Wer danach wieder gesetzt hat, hatte die Abrechnung der vorigen schon vor Augen.
    const aus = treffer.some(z => z >= ab && z <= bis) ? w.ja : i < wetten.length - 1 || jetzt >= bis + WETT_KARENZ ? !w.ja : null;
    if (aus === null) return { ...w, ab, bis, aus, fach, punkte: gewinn * fach };
    serie = aus ? serie + 1 : 0;
    if (aus) punkte += gewinn * fach;
    return { ...w, ab, bis, aus, fach, punkte: aus ? gewinn * fach : 0, verteilen: aus ? schluecke * fach : 0, trinken: aus ? 0 : w.ja ? 1 : 2 };
  });
  return { punkte, serie, liste };
}
// Die Wettkonten dieses Handys aus dem Speicher: mehrere Namen, damit ein Handy für alle reicht. Nach zwölf Stunden Pause fängt jeder bei null an.
// Ein leeres Konto. So fängt ein Name an, und so steht er wieder da, wenn der Spielleiter die Wetten zurücksetzt.
function neuesKonto(name, jetzt, basis = 0, gemeldet = -1) {
  return { name, basis, wetten: [], roulette: [], naechster: [], sorte: [], seit: jetzt, automat: { drehs: 0, punkte: 0, letzter: null }, karten: { punkte: 0, haende: 0, hand: null }, zuletzt: jetzt, gemeldet };
}
function gueltigeKonten(wert, jetzt) {
  if (!Array.isArray(wert)) return [];
  const zahl = x => Number.isInteger(x) && x >= 0 && x <= 99999, walzen = w => Array.isArray(w) && w.length === 3 && w.every(x => Number.isInteger(x) && x >= 0 && x < WALZE.length);
  const blatt = (liste, mindestens) => Array.isArray(liste) && liste.length >= mindestens && liste.length <= 22 && liste.every(n => Number.isInteger(n) && n >= 0 && n < 52);
  const hand = h => h && typeof h === "object" && Number.isInteger(h.einsatz) && h.einsatz >= 1 && h.einsatz <= KARTEN_EINSATZ_MAX && blatt(h.spieler, 2) && blatt(h.bank, 1) && typeof h.fertig === "boolean"
    ? { einsatz: h.einsatz, spieler: [...h.spieler], bank: [...h.bank], fertig: h.fertig } : null;
  const konten = wert.filter(k => k && typeof k === "object" && zahl(k.basis) && Array.isArray(k.wetten) && Number.isFinite(k.zuletzt) && k.zuletzt + RUNDEN_DAUER > jetzt)
    .map(k => ({ name: gueltigerName(k.name), basis: k.basis, zuletzt: k.zuletzt, gemeldet: zahl(k.gemeldet) ? k.gemeldet : -1,
      wetten: k.wetten.filter(w => w && Number.isFinite(w.t) && typeof w.minuten === "number" && Object.hasOwn(WETT_ZEITEN, w.minuten) && typeof w.ja === "boolean")
        .map(w => ({ t: w.t, minuten: w.minuten, ja: w.ja })).sort((x, y) => x.t - y.t).slice(-600),
      roulette: (Array.isArray(k.roulette) ? k.roulette : []).filter(w => w && Number.isFinite(w.t) && typeof w.feld === "string" && Object.hasOwn(FELDER, w.feld))
        .map(w => ({ t: w.t, feld: w.feld })).sort((x, y) => x.t - y.t).slice(-600),
      naechster: (Array.isArray(k.naechster) ? k.naechster : []).filter(w => w && Number.isFinite(w.t) && typeof w.plan === "string" && PLAN_KENNUNG.test(w.plan)
        && typeof w.spiel === "string" && SPIEL_PLATZ.test(w.spiel) && (w.i === 0 || w.i === 1) && (w.fach === 1 || w.fach === 2))
        .map(w => ({ t: w.t, plan: w.plan, spiel: w.spiel, i: w.i, fach: w.fach })).sort((x, y) => x.t - y.t).slice(-600),
      sorte: (Array.isArray(k.sorte) ? k.sorte : []).filter(w => w && Number.isFinite(w.t) && gueltigeSorte(w.k)).map(w => ({ t: w.t, k: w.k })).sort((x, y) => x.t - y.t).slice(-600),
      // Ohne gemerkten Zeitpunkt (Konto von vor dem Automaten) zählen die Scans ab der letzten Wette
      seit: Number.isFinite(k.seit) ? k.seit : k.zuletzt,
      automat: k.automat && typeof k.automat === "object" && zahl(k.automat.drehs) && zahl(k.automat.punkte) ? { drehs: k.automat.drehs, punkte: k.automat.punkte, letzter: walzen(k.automat.letzter) ? [...k.automat.letzter] : null } : { drehs: 0, punkte: 0, letzter: null },
      karten: { punkte: k.karten && zahl(k.karten.punkte) ? k.karten.punkte : 0, haende: k.karten && zahl(k.karten.haende) ? k.karten.haende : 0, hand: hand(k.karten?.hand) } }));
  return konten.filter((k, i) => k.name && konten.findIndex(anderes => anderes.name.toLowerCase() === k.name.toLowerCase()) === i).slice(0, WETTER_MAX);
}

// --- Casino: Roulette. Jeder gescannte Becher dreht den Kessel, auch hier tippt nach dem Setzen niemand mehr etwas an.
// Die Zahl hängt nur an der Sekunde, in der der Dienst den Scan bekommen hat. So zeigen alle Handys dieselbe.
const KESSEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]; // Reihenfolge im Kessel: nach der 0 abwechselnd rot und schwarz
const KESSEL_ROT = new Set(KESSEL.filter((_, i) => i % 2));
const kesselFarbe = zahl => zahl === 0 ? "gruen" : KESSEL_ROT.has(zahl) ? "rot" : "schwarz";
function kesselZahl(sekunde) {
  // Die Sekunde wird verrührt, damit aus Scans kurz nacheinander keine erkennbare Folge wird
  let x = Math.imul(sekunde ^ (sekunde >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return ((x ^ (x >>> 16)) >>> 0) % 37;
}
const FELDER = { // worauf man setzen kann. Je seltener das Feld kommt, desto mehr bringt es.
  rot: { name: "Rot", trifft: z => kesselFarbe(z) === "rot", punkte: 2, verteilen: 1 },
  schwarz: { name: "Schwarz", trifft: z => kesselFarbe(z) === "schwarz", punkte: 2, verteilen: 1 },
  zero: { name: "Null", trifft: z => z === 0, punkte: 40, verteilen: 10 },
  d1: { name: "1–12", trifft: z => z >= 1 && z <= 12, punkte: 4, verteilen: 2 },
  d2: { name: "13–24", trifft: z => z >= 13 && z <= 24, punkte: 4, verteilen: 2 },
  d3: { name: "25–36", trifft: z => z >= 25, punkte: 4, verteilen: 2 },
};
// wetten = [{ t, feld }] in der Reihenfolge des Setzens, treffer = Zeiten gescannter Becher in ms. Der erste Scan nach dem Vorlauf entscheidet.
// Wie bei der Treffer-Wette wird nur gespeichert, was gesetzt wurde, nie das Ergebnis.
// Was dieses Handy vom Kessel schon gezeigt hat, reicht bis zum Scan „gesehen“. Der nächste Schritt:
// Ein Scan, der eine Wette von hier entscheidet, wird gedreht, sobald jemand auf den Kessel schaut, vorher bleibt er verdeckt.
// Ein Scan ohne Wette dreht nur, wenn er gerade hereinkommt („live“). Alles andere steht gleich da.
function kesselSchritt(wetten, treffer, gesehen, { schautZu = false, live = 0, nachDrehung = false } = {}) {
  const offen = treffer.filter(z => z > gesehen).sort((a, b) => a - b);
  if (!offen.length) return { drehen: 0, gesehen };
  const entscheidet = z => wetten.some(w => z >= w.t + WETT_VORLAUF && !treffer.some(frueher => frueher >= w.t + WETT_VORLAUF && frueher < z));
  const wichtig = offen.find(entscheidet);
  if (wichtig) return schautZu ? { drehen: wichtig, gesehen } : { drehen: 0, gesehen: offen[offen.indexOf(wichtig) - 1] ?? gesehen };
  if (schautZu && live === offen.at(-1)) return { drehen: live, gesehen };
  // Direkt nach einer Drehung bleibt der Kessel auf seiner Zahl stehen, statt gleich zur neuesten zu springen
  return { drehen: 0, gesehen: nachDrehung ? gesehen : offen.at(-1) };
}
function rouletteStand(wetten, treffer) {
  const zeiten = [...treffer].sort((a, b) => a - b);
  let punkte = 0;
  const liste = wetten.map(w => {
    const ab = w.t + WETT_VORLAUF, scan = zeiten.find(z => z >= ab);
    if (scan === undefined) return { ...w, ab, aus: null };
    const zahl = kesselZahl(Math.floor(scan / 1000)), feld = FELDER[w.feld], aus = feld.trifft(zahl);
    if (aus) punkte += feld.punkte;
    return { ...w, ab, zahl, aus, punkte: aus ? feld.punkte : 0, verteilen: aus ? feld.verteilen : 0, trinken: aus ? 0 : 1 };
  });
  return { punkte, liste };
}

// --- Casino: Automat. Drei Walzen, das Handy würfelt. Jeder gescannte Becher seit dem Eintragen bringt einen Dreh, einer ist geschenkt.
const WALZE = ["🍺", "🎯", "⚔️", "👑", "🏓"];
const automatDreh = (zufall = Math.random) => [0, 1, 2].map(() => Math.floor(zufall() * WALZE.length));
function automatGewinn(w) {
  const sorten = new Set(w).size;
  if (sorten === 1) return WALZE[w[0]] === "👑" ? { punkte: 50, verteilen: 10, trinken: 0 } : { punkte: 10, verteilen: 3, trinken: 0 };
  return sorten === 2 ? { punkte: 1, verteilen: 0, trinken: 0 } : { punkte: 0, verteilen: 0, trinken: 1 };
}
// Ein Spiel ist frei, dazu kommt eins für jeden Becher, der seit dem Eintragen gescannt wurde
const casinoFrei = (konto, treffer, gespielt) => Math.max(0, 1 + treffer.filter(z => z > konto.seit).length - gespielt);
const automatFrei = (konto, treffer) => casinoFrei(konto, treffer, konto.automat.drehs);
const kartenFrei = (konto, treffer) => casinoFrei(konto, treffer, konto.karten.haende);

// --- Casino: 17 und 4. Eine Karte ist eine Zahl von 0 bis 51: Wert BLATT[n % 13], Farbe BLATT_FARBEN[n / 13]. Gezogen wird mit Zurücklegen.
const BLATT = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "D", "K", "A"], BLATT_FARBEN = ["♠", "♥", "♦", "♣"], KARTEN_EINSATZ_MAX = 3;
const spielkarte = (zufall = Math.random) => Math.floor(zufall() * 52);
function handWert(karten) {
  let summe = 0, asse = 0;
  for (const n of karten) { const r = n % 13; summe += r === 12 ? 11 : r >= 8 ? 10 : r + 2; asse += r === 12; }
  while (summe > 21 && asse-- > 0) summe -= 10; // ein Ass zählt 1, wenn 11 zu viel wäre
  return summe;
}
// Die Bank zieht, bis sie mindestens 17 hat
function bankSpielt(bank, zufall = Math.random) {
  const b = [...bank];
  while (handWert(b) < 17) b.push(spielkarte(zufall));
  return b;
}
// „blackjack“ heißt: 21 mit den ersten zwei Karten. Das schlägt jede andere 21.
// Zwei Asse („Feuer“) schlagen alles, auch die 21 der Bank. Das gilt nur für den Spieler, bei der Bank sind zwei Asse einfach 12.
const zweiAsse = karten => karten.length === 2 && karten.every(n => n % 13 === 12);
function handAusgang(spieler, bank) {
  if (zweiAsse(spieler)) return "asse";
  const s = handWert(spieler), b = handWert(bank), sofortS = s === 21 && spieler.length === 2, sofortB = b === 21 && bank.length === 2;
  if (s > 21) return "verloren";
  if (sofortS || sofortB) return sofortS && sofortB ? "gleich" : sofortS ? "blackjack" : "verloren";
  return b > 21 || s > b ? "gewonnen" : s < b ? "verloren" : "gleich";
}
const HAND_ZAHLT = { asse: [4, 2], blackjack: [4, 2], gewonnen: [2, 1], gleich: [0, 0], verloren: [0, 0] }; // [Punkte, Schlücke zum Verteilen] je Schluck Einsatz

// Siegerwette: Hat das Team gewonnen (true), verloren (false), oder ist noch nichts entschieden (null)?
function wettAusgang(t, wette) {
  const [r, m] = wette.spiel.split("-").map(Number);
  if (!t || r >= rundenAnzahl(t) || m >= t.runde1.length >> r) return null;
  const paar = paarung(t, r, m), gewinner = sieger(t, r, m);
  // Zählt nur, wenn das Spiel wirklich gespielt wurde und das Team darin stand (kein Freilos, kein nachträglich geänderter Weg)
  return paar[0] === null || paar[1] === null || gewinner === null || !paar.includes(wette.team) ? null : gewinner === wette.team;
}
// Alle Wetten auf dem Kanal. Wer wettet, wird am Namen erkannt, egal von welchem Handy.
// Pro Name und Spiel zählt die erste Wette („gesetzt ist gesetzt“), bei den Punkten die neueste Meldung.
// Abgerechnet wird jede Wette gegen den letzten Stand ihres Plans, auch wenn inzwischen ein neues Turnier läuft.
// Wann hat der Spielleiter die Wetten zuletzt zurückgesetzt? In ms, 0 heißt nie.
function wettenNeu(nachrichten, jetzt) {
  return Math.max(0, ...nachrichten.map(n => tischEreignis(n, jetzt)).filter(e => e?.art === "wetten-neu").map(e => e.zeit * 1000));
}
// Mit Quote: Es zählt der Stand in dem Moment, als gesetzt wurde. Liegt das Team da schon 2 Treffer vorn, bringt sein Sieg nur die Hälfte,
// liegt es 2 hinten, das Doppelte, ab 4 das Dreifache. Verlieren kostet immer den ganzen Einsatz.
const siegQuote = vorsprung => vorsprung >= 2 ? .5 : vorsprung <= -4 ? 3 : vorsprung <= -2 ? 2 : 1;
function wettQuote(t, wette, treffer) {
  const [r, m] = wette.spiel.split("-").map(Number);
  const i = !t || r >= rundenAnzahl(t) || m >= t.runde1.length >> r ? -1 : paarung(t, r, m).indexOf(wette.team);
  if (i < 0) return 1;
  const vorher = treffer.filter(x => x.plan === wette.plan && x.spiel === wette.spiel && x.zeit <= wette.zeit * 1000);
  return siegQuote(vorher.filter(x => x.i === i).length - vorher.filter(x => x.i !== i).length);
}
function wettStand(nachrichten, jetzt) {
  const ereignisse = nachrichten.map(n => tischEreignis(n, jetzt)).filter(Boolean).sort((a, b) => a.zeit - b.zeit || a.z - b.z);
  const plaene = new Map(), wetten = new Map(), leute = new Map(), { treffer } = spielstand(nachrichten, jetzt);
  for (const e of ereignisse) {
    if (e.art === "turnier" && e.t?.id) plaene.set(e.t.id, e.t);
    if (e.art === "wetten-neu") { wetten.clear(); leute.clear(); } // zurückgesetzt: Was davor gesetzt und gemeldet wurde, zählt nicht mehr. Der Plan bleibt.
    if (e.art !== "wette") continue;
    const wer = e.name.toLowerCase(), platz = e.wette && JSON.stringify([wer, e.wette.plan, e.wette.spiel]);
    leute.set(wer, { wer, name: e.name, wurf: e.wurf, sieg: 0 });
    if (platz && !wetten.has(platz)) wetten.set(platz, { wer, name: e.name, zeit: e.zeit, ...e.wette });
  }
  for (const wette of wetten.values()) {
    wette.fach = wettQuote(plaene.get(wette.plan), wette, treffer);
    wette.verteilen = Math.ceil(wette.einsatz * wette.fach);
    wette.gewonnen = wettAusgang(plaene.get(wette.plan), wette);
    if (wette.gewonnen) leute.get(wette.wer).sieg += 2 * wette.einsatz * wette.fach; // ein richtiger Sieger bringt doppelt so viele Punkte wie Schlücke gesetzt, mal Quote
  }
  return { wetten: [...wetten.values()], leute: [...leute.values()] };
}

// Geht die Zahl der Spieler nicht auf, werden die Teams so gleich wie möglich. Allein spielt niemand, solange es anders geht:
// Bei 2er-Teams und ungerader Zahl gibt es deshalb ein 3er-Team, bei 3er-Teams notfalls 2er-Teams.
function teamAnzahl(spieler, groesse) {
  let anzahl = Math.max(2, Math.ceil(spieler / groesse));
  while (anzahl > 2 && spieler / anzahl < 2) anzahl--;
  return anzahl;
}
function losen(namen, groesse, zufall = Math.random) {
  const teams = Array.from({ length: teamAnzahl(namen.length, groesse) }, () => []);
  mischen(namen, zufall).forEach((name, i) => teams[i % teams.length].push(name));
  return teams;
}
// So heißt ein gelostes Team im Turnierplan: der gewürfelte Name, dahinter in Klammern, wer drin ist.
const teamName = (name, team) => `${name} (${team.length < 2 ? team[0] : team.slice(0, -1).join(", ") + " & " + team[team.length - 1]})`;
// Für die Anzeige wieder getrennt: [Name, Mitglieder] oder [ganzer Name, ""] bei von Hand eingetragenen Teams.
const teamTeile = name => { const teile = /^(.*?) \((.*)\)$/.exec(name); return teile ? [teile[1], teile[2]] : [name, ""]; };

// Was in einem gescannten Code steht, ist fremde Eingabe: Es zählt nur das Kürzel einer bekannten Kategorie.
function kategorieAusCode(text, kategorien) {
  try {
    const adresse = new URL(text), k = adresse.searchParams.get("k");
    return /^https?:$/.test(adresse.protocol) && k !== null && Object.hasOwn(kategorien, k) ? k : null;
  } catch { return null; } // kein Link
}

// --- Ballwurf auf der Startseite. Die Platte von oben: x/y in Pixeln, z ist die Höhe über dem Tisch, Zeit in ms.
const SCHWERKRAFT = 0.0022; // Pixel pro ms²
const ABWURF_HOCH = 0.75;   // Steigtempo beim Abwurf, ergibt knapp 0,7 s Flug
const WURF_FAKTOR = 0.38;   // wie viel vom Fingertempo in Weite umgesetzt wird
const FINGER_MAX = 2.4;     // Pixel pro ms; schnellere Wischer fliegen nicht weiter

function abwurf(x, y, fingerVx, fingerVy) {
  const tempo = Math.hypot(fingerVx, fingerVy);
  const faktor = WURF_FAKTOR * Math.min(tempo, FINGER_MAX) / (tempo || 1);
  return { x, y, z: 0, vx: fingerVx * faktor, vy: fingerVy * faktor, vz: ABWURF_HOCH };
}

function ballSchritt(b, dt) {
  return { ...b, x: b.x + b.vx * dt, y: b.y + b.vy * dt, z: b.z + b.vz * dt - SCHWERKRAFT * dt * dt / 2, vz: b.vz - SCHWERKRAFT * dt };
}

// Wo der Ball aufkommt: im Becher, auf einem Becherrand oder auf dem Tisch.
// becher = [{ x, y, r }] mit r als Außenradius. Die Öffnung ist kleiner als der Rand.
function landung(b, becher) {
  for (const c of becher) {
    const abstand = Math.hypot(b.x - c.x, b.y - c.y);
    if (abstand < c.r * 0.72) return { typ: "treffer", becher: c };
    if (abstand < c.r * 1.05) return { typ: "rand", becher: c };
  }
  return { typ: "tisch" };
}

function abprall(b, wo, zufall = Math.random) {
  if (wo.typ === "rand") {
    // Vom Rand springt der Ball vom Bechermittelpunkt weg, mit etwas Zufall.
    const dx = b.x - wo.becher.x, dy = b.y - wo.becher.y, abstand = Math.hypot(dx, dy) || 1;
    const tempo = Math.hypot(b.vx, b.vy) * 0.6 + 0.08;
    return { ...b, z: 0, vx: dx / abstand * tempo + (zufall() - 0.5) * 0.1, vy: dy / abstand * tempo + (zufall() - 0.5) * 0.1, vz: -b.vz * 0.5 };
  }
  return { ...b, z: 0, vx: b.vx * 0.72, vy: b.vy * 0.72, vz: -b.vz * 0.58 };
}

// ---------- Wer hat geworfen? ----------
// Der Becher-Sticker sagt, auf welcher Tischseite der Becher stand. Wie alles aus einem Code ist das fremde Eingabe: nur a oder b zählt.
const gueltigeSeite = s => (s === "a" || s === "b" ? s : "");
function seiteAusCode(text) { try { return gueltigeSeite(new URL(text).searchParams.get("s")); } catch { return ""; } }
// Das laufende Spiel: das erste im Plan (Runde für Runde, von oben nach unten), in dem beide Teams feststehen und noch niemand gewonnen hat.
// Sein erstes Team steht auf Seite A, das zweite auf Seite B.
function laufendesSpiel(t) {
  try {
    for (let r = 0; r < rundenAnzahl(t); r++) for (let m = 0; m < t.runde1.length >> r; m++) {
      const [a, b] = paarung(t, r, m);
      if (a !== null && b !== null && !sieger(t, r, m)) return { r, m, teams: [a, b] };
    }
  } catch {} // kein oder ein kaputter Plan
  return null;
}
// Ein Name aus dem Team, das geworfen hat, also aus dem anderen als dem getroffenen. Wer genau geworfen hat, weiß niemand: der Zufall wählt.
// Von Hand eingetragene Teams haben keine Mitglieder im Namen, dann gibt es keinen.
// shortcut: ein Spielername mit „, “ oder „ & “ darin wird hier zerteilt; dann müsste der Plan die Mitglieder als Liste führen.
function werferName(spiel, seite, zufall = Math.random) {
  const i = { a: 0, b: 1 }[gueltigeSeite(seite)];
  if (i === undefined || !Array.isArray(spiel?.teams)) return "";
  const namen = teamTeile(String(spiel.teams[1 - i]))[1].split(/, | & /).filter(Boolean);
  return namen.length ? namen[Math.min(namen.length - 1, Math.floor(zufall() * namen.length))] : "";
}
// Auf der Karte steht dann der Name statt „der Werfer“.
const mitWerfer = (text, name) => (name ? text.replace(/\b[Dd]e[rnm] Werfer\b/g, () => name) : text);

// ---------- Spielstand ----------
// Jeder Scan mit Tischseite ist ein Treffer in dem Spiel, das in dem Moment lief: Getroffen wurde das Team auf dieser Seite, den Treffer bekommt das andere.
// Welches Spiel lief, sagt der Plan, wie er zu der Zeit galt. Heraus kommen die Treffer [{ zeit (ms), plan, spiel, i }] in der Reihenfolge der Zeit
// (i = 0 für das erste Team des Spiels, 1 für das zweite) und der Stand pro Spiel als Map „plan|spiel“ → [Treffer erstes Team, Treffer zweites].
// shortcut: Ein zweimal gescannter Sticker zählt zweimal; dann müsste jeder Sticker eine eigene Nummer tragen.
function spielstand(nachrichten, jetzt) {
  const ereignisse = nachrichten.map(n => tischEreignis(n, jetzt)).filter(e => e && (e.art === "turnier" || (e.art === "treffer" && e.s)))
    .sort((a, b) => a.zeit - b.zeit || (b.art === "turnier") - (a.art === "turnier") || a.z - b.z); // in derselben Sekunde: erst der Plan, dann der Treffer
  const treffer = [], stand = new Map();
  let t = null;
  for (const e of ereignisse) {
    if (e.art === "turnier") { t = e.t; continue; }
    const spiel = t?.id ? laufendesSpiel(t) : null;
    if (!spiel) continue;
    const platz = spiel.r + "-" + spiel.m, i = e.s === "a" ? 1 : 0;
    treffer.push({ zeit: e.zeit * 1000, plan: t.id, spiel: platz, i });
    if (!stand.has(t.id + "|" + platz)) stand.set(t.id + "|" + platz, [0, 0]);
    stand.get(t.id + "|" + platz)[i]++;
  }
  return { treffer, stand };
}

// --- Nächster Treffer: Welches Team trifft als Nächstes? Der erste Treffer im selben Spiel nach dem Vorlauf entscheidet.
// wetten = [{ t, plan, spiel, i, fach }] (fach 2, wenn das Team beim Setzen hinten lag), treffer aus spielstand(), t = der Plan von jetzt.
// Läuft das Spiel nicht mehr und kein Treffer hat entschieden, ist die Wette verfallen: nichts gewonnen, nichts zu trinken.
// shortcut: Die Treffer kommen nur vom Kanal. Ohne Netz steht eine entschiedene Wette als offen da; dann müssten sie wie die Scan-Zeiten auf dem Handy liegen.
const NAECHSTER = { punkte: 2, verteilen: 1, trinken: 1 };
function naechsterStand(wetten, treffer, t) {
  const spiel = t ? laufendesSpiel(t) : null, laeuft = spiel && t.id + "|" + spiel.r + "-" + spiel.m;
  let punkte = 0;
  const liste = wetten.map(w => {
    const ab = w.t + WETT_VORLAUF, scan = treffer.find(x => x.plan === w.plan && x.spiel === w.spiel && x.zeit >= ab);
    if (!scan) return { ...w, ab, aus: null, verfallen: !!t && laeuft !== w.plan + "|" + w.spiel };
    const aus = scan.i === w.i;
    if (aus) punkte += NAECHSTER.punkte * w.fach;
    return { ...w, ab, aus, verfallen: false, punkte: aus ? NAECHSTER.punkte * w.fach : 0, verteilen: aus ? NAECHSTER.verteilen * w.fach : 0, trinken: aus ? 0 : NAECHSTER.trinken };
  });
  return { punkte, liste };
}

// --- Nächste Sorte: Welche Sorte Becher fällt als Nächstes? Der erste gescannte Becher nach dem Vorlauf entscheidet, egal auf welcher Seite.
// Braucht kein Turnier. Punkte und Schlücke folgen der Seltenheit im Dreieck: 4 Schluck, 3 Trickshot, 2 Duell, 1 Königsbecher.
// shortcut: feste Punkte, auch wenn von einer Sorte kein Becher mehr steht. Die App weiß nicht sicher, welche Becher noch stehen (Karten stellen welche zurück).
const SORTE = { punkte: { s: 2, t: 3, c: 5, k: 10 }, verteilen: { s: 1, t: 2, c: 3, k: 5 }, trinken: 1 };
const gueltigeSorte = k => (typeof k === "string" && Object.hasOwn(SORTE.punkte, k) ? k : "");
// Die gescannten Becher mit Sorte, der Reihe nach: [{ zeit in ms, k }]
function sortenTreffer(nachrichten, jetzt) {
  return nachrichten.map(n => tischEreignis(n, jetzt)).filter(e => e?.art === "treffer" && e.k).sort((a, b) => a.zeit - b.zeit || a.z - b.z).map(e => ({ zeit: e.zeit * 1000, k: e.k }));
}
// wetten = [{ t, k }], treffer aus sortenTreffer()
function sorteStand(wetten, treffer) {
  let punkte = 0;
  const liste = wetten.map(w => {
    const ab = w.t + WETT_VORLAUF, scan = treffer.find(x => x.zeit >= ab);
    if (!scan) return { ...w, ab, aus: null };
    const aus = scan.k === w.k;
    if (aus) punkte += SORTE.punkte[w.k];
    return { ...w, ab, aus, gefallen: scan.k, punkte: aus ? SORTE.punkte[w.k] : 0, verteilen: aus ? SORTE.verteilen[w.k] : 0, trinken: aus ? 0 : SORTE.trinken };
  });
  return { punkte, liste };
}

if (typeof module !== "undefined") module.exports = { schluckZahl, sorteStand, sortenTreffer, SORTE, gueltigeSorte, zieheKarte, mischen, mischeAufbau, gueltigerAufbau, neuesTurnier, rundenAnzahl, paarung, sieger, zufluss, setzeSieger, STUFEN, gueltigeStufe, kartenText, LOBBY_ZEICHEN, gueltigeLobby, neueLobby, lobbyAusCode, leiterAusCode, gueltigeSeite, seiteAusCode, laufendesSpiel, werferName, mitWerfer, spielstand, naechsterStand, NAECHSTER, siegQuote, qrBild, RUNDEN_DAUER, gueltigeRunde, neuereRunde, rundeAusAntwort, NAME_LAENGE, TEAMNAME_LAENGE, SPIELER_MAX, gueltigerName, gueltigesTurnier, tischEreignis, teamsStand, turnierStand, EINSATZ_MAX, WETTER_MAX, WETT_ZEITEN, WETT_VORLAUF, WETT_KARENZ, serienFach, wurfStand, neuesKonto, gueltigeKonten, wettenNeu, KESSEL, kesselFarbe, kesselZahl, FELDER, rouletteStand, kesselSchritt, WALZE, automatDreh, automatGewinn, automatFrei, kartenFrei, BLATT, BLATT_FARBEN, KARTEN_EINSATZ_MAX, spielkarte, handWert, bankSpielt, handAusgang, zweiAsse, HAND_ZAHLT, wettAusgang, wettStand, teamAnzahl, losen, teamName, teamTeile, kategorieAusCode, abwurf, ballSchritt, landung, abprall };
