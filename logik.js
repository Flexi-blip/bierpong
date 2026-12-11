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

if (typeof module !== "undefined") module.exports = { zieheKarte, mischen, neuesTurnier, rundenAnzahl, paarung, sieger, setzeSieger };
