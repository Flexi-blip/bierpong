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
function kartenText(text, stufe) {
  const { faktor } = STUFEN[gueltigeStufe(stufe)];
  return text.replace(/\{(\d+)\}/g, (_, zahl) => {
    const n = Math.max(1, Math.ceil(zahl * faktor)); // aufrunden: aus 3 Schlücken werden entspannt 2, nie 0
    return n === 1 ? "einen Schluck" : n + " Schlücke";
  });
}

// --- Runde: Der Spielleiter stellt den Härtegrad für alle ein. Der Stand kommt aus dem Netz oder aus dem Speicher des Handys.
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

if (typeof module !== "undefined") module.exports = { zieheKarte, mischen, neuesTurnier, rundenAnzahl, paarung, sieger, setzeSieger, STUFEN, gueltigeStufe, kartenText, RUNDEN_DAUER, gueltigeRunde, neuereRunde, rundeAusAntwort, kategorieAusCode, abwurf, ballSchritt, landung, abprall };
