// Selbsttest für Karten und Spiellogik. Aufruf: node test.js
const assert = require("node:assert/strict");
const { KATEGORIEN, AUFBAU } = require("./karten.js");
const { zieheKarte, mischen, neuesTurnier, rundenAnzahl, paarung, sieger, setzeSieger, STUFEN, gueltigeStufe, kartenText, kategorieAusCode, RUNDEN_DAUER, gueltigeRunde, neuereRunde, rundeAusAntwort } = require("./logik.js");

// Karten: jede Kategorie hat gültige, eindeutige Karten
assert.deepEqual(Object.keys(KATEGORIEN), ["s", "t", "c", "k"], "Die Kürzel stecken in den QR-Codes");
for (const [k, kat] of Object.entries(KATEGORIEN)) {
  assert.ok(kat.name && kat.symbol && kat.kurz, `Kategorie ${k} unvollständig`);
  assert.ok(kat.karten.length >= 1, `Kategorie ${k} hat keine Karten`);
  for (const karte of kat.karten) {
    assert.ok(Array.isArray(karte) && karte.length === 2, `Karte in ${k} braucht genau Titel und Text: ${JSON.stringify(karte)}`);
    assert.ok(karte.every(teil => typeof teil === "string" && teil.trim()), `Leerer Titel oder Text in ${k}: ${JSON.stringify(karte)}`);
  }
  const titel = kat.karten.map(karte => karte[0]);
  assert.equal(new Set(titel).size, titel.length, `Doppelter Kartentitel in ${k}`);
}

// Härtegrad: Schluckzahlen werden umgerechnet, einer heißt „einen Schluck“, es bleibt nie eine Klammer stehen
assert.deepEqual(Object.keys(STUFEN), ["entspannt", "normal", "eskalativ"]);
assert.equal(kartenText("Trink {1}, verteile {2}, {3} und {5}.", "normal"), "Trink einen Schluck, verteile 2 Schlücke, 3 Schlücke und 5 Schlücke.");
assert.equal(kartenText("Trink {1}, verteile {2}, {3} und {5}.", "entspannt"), "Trink einen Schluck, verteile einen Schluck, 2 Schlücke und 3 Schlücke.");
assert.equal(kartenText("Trink {1}, verteile {2}, {3} und {5}.", "eskalativ"), "Trink 2 Schlücke, verteile 4 Schlücke, 6 Schlücke und 10 Schlücke.");
for (const kaputt of [undefined, null, "", "toString", "__proto__", 7, {}]) {
  assert.equal(gueltigeStufe(kaputt), "normal", `Stufe ${String(kaputt)} muss als normal zählen`);
  assert.equal(kartenText("{2}", kaputt), "2 Schlücke");
}
for (const stufe of Object.keys(STUFEN))
  for (const kat of Object.values(KATEGORIEN))
    for (const [titel, text] of kat.karten) {
      const fertig = kartenText(text, stufe);
      assert.ok(!/[{}]/.test(fertig), `Klammer bleibt stehen in „${titel}“: ${fertig}`);
      assert.ok(fertig.length <= 180, `„${titel}“ ist mit ${fertig.length} Zeichen zu lang für die Karte`);
    }

// Runde: Die neueste gültige Nachricht zählt, Fremdes wird übersprungen, und nach 12 Stunden ist alles wieder normal
{
  const jetzt = 1_800_000_000_000, sek = jetzt / 1000, keine = { stufe: "normal", leiter: "", bis: 0, zeit: 0, z: 0 };
  const zeile = (inhalt, alter = 60, event = "message") => JSON.stringify({ id: "x", time: sek - alter, event, topic: "t", message: typeof inhalt === "string" ? inhalt : JSON.stringify(inhalt) });
  const stand = (stufe, leiter, alter, z = 0) => ({ stufe, leiter, bis: jetzt - alter * 1000 + RUNDEN_DAUER, zeit: sek - alter, z });
  assert.equal(RUNDEN_DAUER, 12 * 3600 * 1000);
  assert.deepEqual(rundeAusAntwort("", jetzt), keine, "Keine Nachricht heißt keine Runde");
  assert.deepEqual(rundeAusAntwort(zeile({ stufe: "eskalativ", leiter: "abc12345", z: 7 }) + "\n", jetzt), stand("eskalativ", "abc12345", 60, 7));
  const mehrere = [zeile({ stufe: "eskalativ", leiter: "abc12345" }, 300), zeile({ stufe: "entspannt", leiter: "def67890" }, 200),
    zeile({ stufe: "quatsch" }, 100), zeile("kein json", 90), "{kaputt", zeile({ stufe: "eskalativ" }, 80, "open"), ""].join("\n");
  assert.deepEqual(rundeAusAntwort(mehrere, jetzt), stand("entspannt", "def67890", 200), "Die neueste gültige Nachricht zählt");
  assert.deepEqual(rundeAusAntwort(zeile({ stufe: "eskalativ", leiter: "abc12345" }, 13 * 3600), jetzt), keine, "Nach 12 Stunden ist die Runde vorbei");
  assert.equal(rundeAusAntwort(zeile({ stufe: "eskalativ", leiter: "<script>alert(1)</script>" }), jetzt).leiter, "", "Unsinn als Spielleiter-Kennung");
  assert.deepEqual(rundeAusAntwort(zeile({ stufe: "normal", leiter: "" }), jetzt), stand("normal", "", 60), "Runde beendet");
  // Der Dienst liefert durcheinander (so gemessen): Die Reihenfolge der Zeilen darf nichts entscheiden
  const wirr = [zeile({ stufe: "eskalativ", leiter: "abc12345", z: 2000 }, 10), zeile({ stufe: "entspannt", leiter: "abc12345", z: 3000 }, 9),
    zeile({ stufe: "normal", leiter: "abc12345", z: 1000 }, 10), zeile({ stufe: "normal", leiter: "abc12345", z: 2500 }, 20)].join("\n");
  assert.deepEqual(rundeAusAntwort(wirr, jetzt), stand("entspannt", "abc12345", 9, 3000), "Spätere Sekunde gewinnt");
  assert.deepEqual(rundeAusAntwort(wirr.split("\n").filter((_, i) => i !== 1).join("\n"), jetzt), stand("eskalativ", "abc12345", 10, 2000), "Gleiche Sekunde: der höhere Zähler gewinnt, nicht die letzte Zeile");
  assert.equal(rundeAusAntwort([zeile({ stufe: "eskalativ" }), zeile({ stufe: "entspannt" })].join("\n"), jetzt).stufe, "entspannt", "Ohne Zähler bleibt es bei der letzten Zeile");
  // Der Dienst hinkt hinterher: Was das Handy schon weiß, wird nicht von Älterem überschrieben
  const eigen = stand("eskalativ", "abc12345", 5, 9000);
  assert.equal(neuereRunde(eigen, keine), eigen, "Leere Antwort löscht die Runde nicht");
  assert.equal(neuereRunde(eigen, stand("normal", "abc12345", 6, 9999)), eigen, "Ältere Nachricht überschreibt die eigene");
  assert.equal(neuereRunde(eigen, stand("normal", "abc12345", 5, 8000)), eigen, "Gleiche Sekunde, kleinerer Zähler");
  const fremd = stand("normal", "", 4);
  assert.equal(neuereRunde(eigen, fremd), fremd, "Neuere Nachricht gewinnt");
  assert.deepEqual(neuereRunde(eigen, { ...eigen }), eigen, "Dieselbe Nachricht");
  assert.equal(neuereRunde(keine, keine), keine);
  // Aus dem Speicher des Handys: abgelaufen oder kaputt zählt als keine Runde, die Laufzeit lässt sich nicht verlängern
  for (const kaputt of [null, undefined, "x", 7, [], {}, { stufe: "eskalativ" }, { stufe: "eskalativ", bis: jetzt - 1 }, { stufe: "eskalativ", bis: "bald" }])
    assert.deepEqual(gueltigeRunde(kaputt, jetzt), keine, `Runde ${JSON.stringify(kaputt)}`);
  assert.deepEqual(gueltigeRunde({ stufe: "toString", leiter: 5, bis: jetzt + 1000, zeit: "x", z: null }, jetzt), { stufe: "normal", leiter: "", bis: jetzt + 1000, zeit: 0, z: 0 });
  assert.equal(gueltigeRunde({ stufe: "eskalativ", leiter: "abc12345", bis: jetzt * 2 }, jetzt).bis, jetzt + RUNDEN_DAUER);
}

// Gescannter Code: Nur das Kürzel einer bekannten Kategorie zählt, alles andere wird abgelehnt
assert.equal(kategorieAusCode("https://flexi-blip.github.io/bierpong/?k=t", KATEGORIEN), "t");
assert.equal(kategorieAusCode("https://flexi-blip.github.io/bierpong/?p=david", KATEGORIEN), null);
assert.equal(kategorieAusCode("https://flexi-blip.github.io/bierpong/?k=toString", KATEGORIEN), null);
assert.equal(kategorieAusCode("https://flexi-blip.github.io/bierpong/?k=", KATEGORIEN), null);
assert.equal(kategorieAusCode("https://boese.example/?k=s", KATEGORIEN), "s", "Fremde Adresse: Es zählt nur das Kürzel, geöffnet wird die eigene Seite");
assert.equal(kategorieAusCode("javascript:alert(1)//?k=s", KATEGORIEN), null);
assert.equal(kategorieAusCode("WIFI:S:Party;;", KATEGORIEN), null);
assert.equal(kategorieAusCode("", KATEGORIEN), null);

// Aufbau: zehn Becher, nur bekannte Kategorien
const becher = [...AUFBAU.join("")];
assert.equal(becher.length, 10);
assert.ok(becher.every(k => k in KATEGORIEN));

// Karten ziehen: erst alle einmal, dann neu mischen ohne direkte Wiederholung
for (let lauf = 0; lauf < 200; lauf++) {
  let gesehen = [], letzte;
  const gezogen = [];
  for (let i = 0; i < 10; i++) ({ index: letzte, gesehen } = zieheKarte(10, gesehen), gezogen.push(letzte));
  assert.equal(new Set(gezogen).size, 10, "Wiederholung, bevor der Stapel durch war");
  const danach = zieheKarte(10, gesehen);
  assert.notEqual(danach.index, letzte, "Letzte Karte direkt wiederholt");
  assert.deepEqual(danach.gesehen, [danach.index]);
}
assert.equal(zieheKarte(1, [0]).index, 0, "Stapel mit einer Karte");
assert.ok(zieheKarte(3, [7, 99, "x"]).index < 3, "Alte Merkliste nach gekürztem Stapel");

// Mischen behält alle Teams
assert.deepEqual(mischen(["a", "b", "c", "d"]).sort(), ["a", "b", "c", "d"]);

// Turnier: für jede Teamzahl ein gültiger Baum, der sich bis zum Sieger durchspielen lässt
for (let n = 2; n <= 33; n++) {
  const teams = Array.from({ length: n }, (_, i) => "Team " + (i + 1));
  let t = neuesTurnier(teams);
  assert.deepEqual(t.runde1.flat().filter(Boolean).sort(), [...teams].sort(), `${n} Teams: jedes Team genau einmal`);
  assert.ok(t.runde1.every(([a]) => a !== null), `${n} Teams: Freilos gegen Freilos`);
  const runden = rundenAnzahl(t);
  assert.equal(2 ** runden, t.runde1.length * 2);
  assert.equal(sieger(t, runden - 1, 0), n === 2 ? null : sieger(t, runden - 1, 0)); // wirft nicht
  for (let r = 0; r < runden; r++)
    for (let m = 0; m < t.runde1.length >> r; m++) {
      const [a, b] = paarung(t, r, m);
      if (r === 0 && b === null) { assert.equal(sieger(t, r, m), a); continue; }
      assert.ok(a !== null && b !== null, `${n} Teams: Runde ${r} Spiel ${m} unvollständig`);
      t = setzeSieger(t, r, m, b);
      assert.equal(sieger(t, r, m), b);
    }
  assert.ok(teams.includes(sieger(t, runden - 1, 0)), `${n} Teams: kein Turniersieger`);
}

// Ein geändertes Ergebnis lässt alle Folgespiele verfallen, andere Äste bleiben
let t = neuesTurnier(["A", "B", "C", "D", "E", "F", "G", "H"]); // A-H, B-G, C-F, D-E
for (const [r, m, name] of [[0, 0, "A"], [0, 1, "B"], [0, 2, "C"], [0, 3, "D"], [1, 0, "A"], [1, 1, "C"], [2, 0, "A"]]) t = setzeSieger(t, r, m, name);
assert.equal(sieger(t, 2, 0), "A");
assert.equal(setzeSieger(t, 0, 0, "A"), t, "Gleiches Ergebnis ändert nichts");
t = setzeSieger(t, 0, 1, "G");
assert.deepEqual(paarung(t, 1, 0), ["A", "G"]);
assert.equal(sieger(t, 1, 0), null, "Halbfinale muss neu gespielt werden");
assert.equal(sieger(t, 2, 0), null, "Finale muss neu gespielt werden");
assert.equal(sieger(t, 1, 1), "C", "Anderer Ast bleibt");
assert.equal(sieger({ ...t, tipps: { ...t.tipps, "1-0": "Z" } }, 1, 0), null, "Unbekannter Name zählt nicht");

// Ballwurf: Flugzeit und Weite passen zu den Konstanten, zu schnelle Wischer werden begrenzt
{
  const { abwurf, ballSchritt, landung, abprall } = require("./logik.js");
  let b = abwurf(100, 400, 0, -1.2), zeit = 0;
  while (!(b.z <= 0 && b.vz < 0)) { b = ballSchritt(b, 8); zeit += 8; }
  assert.ok(Math.abs(zeit - 682) < 20, `Flugzeit ${zeit} ms`);
  assert.ok(Math.abs(400 - b.y - 311) < 12, `Wurfweite ${400 - b.y} px`);
  assert.equal(b.x, 100);
  const schnell = abwurf(0, 0, 30, -40);
  assert.ok(Math.abs(Math.hypot(schnell.vx, schnell.vy) - 2.4 * 0.38) < 1e-9, "Fingertempo nicht begrenzt");
  assert.deepEqual([abwurf(0, 0, 0, 0).vx, abwurf(0, 0, 0, 0).vy], [0, 0]);

  // Landung: Öffnung, Rand, Tisch
  const becher = [{ x: 0, y: 0, r: 30 }, { x: 200, y: 0, r: 30 }];
  assert.equal(landung({ x: 205, y: 5 }, becher).becher, becher[1]);
  assert.equal(landung({ x: 10, y: 0 }, becher).typ, "treffer");
  assert.equal(landung({ x: 25, y: 0 }, becher).typ, "rand");
  assert.equal(landung({ x: 100, y: 0 }, becher).typ, "tisch");

  // Abprall: vom Tisch flacher weiter, vom Rand weg vom Becher, und nach wenigen Aufsetzern ist Ruhe
  const kommtAn = { x: 25, y: 0, z: -1, vx: -0.3, vy: 0, vz: -0.75 };
  const vomTisch = abprall(kommtAn, { typ: "tisch" });
  assert.ok(vomTisch.vz > 0 && vomTisch.vz < 0.75 && vomTisch.vx > -0.3 && vomTisch.z === 0);
  const vomRand = abprall(kommtAn, { typ: "rand", becher: becher[0] }, () => 0.5);
  assert.ok(vomRand.vx > 0 && vomRand.vz > 0, "Vom Rand muss der Ball vom Becher weg springen");
  let hoch = 0.75, aufsetzer = 0;
  while (hoch >= 0.12) { hoch = abprall({ ...kommtAn, vz: -hoch }, { typ: "tisch" }).vz; aufsetzer++; }
  assert.ok(aufsetzer <= 5, `Ball kommt nach ${aufsetzer} Aufsetzern nicht zur Ruhe`);
}

// Offline-Liste: Der Service Worker kennt genau die Dateien, die die Seite braucht
{
  const fs = require("node:fs"), path = require("node:path");
  const liste = JSON.parse(fs.readFileSync(path.join(__dirname, "sw.js"), "utf8").match(/const DATEIEN = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]$/, "]"));
  const nurZumBauen = /^(\.git|\.nojekyll|README\.md|test\.js|sw\.js|qr-erzeugen\.swift|schrift\/OFL\.txt|fremd\/jsqr-LICENSE\.txt|\.DS_Store)/;
  const vorhanden = fs.readdirSync(__dirname, { recursive: true, withFileTypes: true })
    .filter(eintrag => eintrag.isFile())
    .map(eintrag => path.relative(__dirname, path.join(eintrag.parentPath, eintrag.name)).split(path.sep).join("/"))
    .filter(datei => !nurZumBauen.test(datei))
    .map(datei => datei === "index.html" ? "./" : datei);
  assert.deepEqual([...liste].sort(), vorhanden.sort(), "sw.js und die Dateien im Ordner passen nicht zusammen");

  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "manifest.webmanifest"), "utf8"));
  for (const icon of manifest.icons) assert.ok(liste.includes(icon.src), `Icon ${icon.src} fehlt offline`);
}

console.log("Alles in Ordnung.");
