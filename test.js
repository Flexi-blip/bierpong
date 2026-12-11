// Selbsttest für Karten und Spiellogik. Aufruf: node test.js
const assert = require("node:assert/strict");
const { KATEGORIEN, AUFBAU, ZUSCHAUER, TEAMNAMEN } = require("./karten.js");
const { zieheKarte, mischen, neuesTurnier, rundenAnzahl, paarung, sieger, setzeSieger, STUFEN, gueltigeStufe, kartenText, kategorieAusCode, RUNDEN_DAUER, gueltigeRunde, neuereRunde, rundeAusAntwort, NAME_LAENGE, TEAMNAME_LAENGE, SPIELER_MAX, gueltigerName, gueltigesTurnier, tischEreignis, teamsStand, turnierStand, teamAnzahl, losen, teamName, teamTeile } = require("./logik.js");

// Karten: jede Kategorie hat gültige, eindeutige Karten
assert.deepEqual(Object.keys(KATEGORIEN), ["s", "t", "c", "k"], "Die Kürzel stecken in den QR-Codes");
assert.ok(!("z" in KATEGORIEN), "„z“ gehört den Zuschauer-Karten");
for (const [k, kat] of Object.entries({ ...KATEGORIEN, z: ZUSCHAUER })) {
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
  for (const kat of [...Object.values(KATEGORIEN), ZUSCHAUER])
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

// Anmeldung und Teams: Der Stand ergibt sich aus allen Nachrichten, egal in welcher Reihenfolge der Dienst sie liefert
{
  const jetzt = 1_800_000_000_000, sek = jetzt / 1000;
  let nr = 0;
  const n = (inhalt, alter = 60) => ({ id: "n" + nr++, time: sek - alter, event: "message", topic: "t", message: typeof inhalt === "string" ? inhalt : JSON.stringify(inhalt) });
  const dabei = (name, alter, z) => n({ art: "dabei", name, z }, alter), raus = (name, alter, z) => n({ art: "raus", name, z }, alter);
  assert.deepEqual(teamsStand([], jetzt), { namen: [], teams: null, teamnamen: null, geaendert: false });
  // Namen: gekürzt, aufgeräumt, nur Text
  assert.equal(gueltigerName("  Anna   Lena \n"), "Anna Lena");
  assert.equal(gueltigerName("x".repeat(40)).length, NAME_LAENGE);
  assert.equal([...gueltigerName("🍺".repeat(40))].length, NAME_LAENGE, "Emoji werden nicht halbiert");
  for (const kaputt of [undefined, null, 5, {}, [], "", "   ", "\n\t"]) assert.equal(gueltigerName(kaputt), "", `Name ${JSON.stringify(kaputt)}`);
  // eintragen, austragen, wieder eintragen; Groß- und Kleinschreibung macht keinen neuen Spieler
  const liste = [dabei("Anna", 50), dabei("Ben", 40), dabei("anna", 30), raus("BEN", 20), dabei("Cem", 10)];
  assert.deepEqual(teamsStand(liste, jetzt).namen, ["Anna", "Cem"]);
  assert.deepEqual(teamsStand([...liste, dabei("Ben", 5)], jetzt).namen, ["Anna", "Cem", "Ben"], "Wer wiederkommt, steht hinten");
  assert.deepEqual(teamsStand([...liste].reverse(), jetzt).namen, ["Anna", "Cem"], "Die Reihenfolge der Zeilen entscheidet nichts");
  // gleiche Sekunde: der Zähler des Absenders entscheidet
  assert.deepEqual(teamsStand([raus("Dana", 9, 2000), dabei("Dana", 9, 1000)], jetzt).namen, []);
  assert.deepEqual(teamsStand([raus("Dana", 9, 1000), dabei("Dana", 9, 2000)], jetzt).namen, ["Dana"]);
  // Fremdes, Kaputtes und Abgelaufenes zählt nicht
  const muell = [n("kein json"), n({ art: "dabei" }), n({ art: "dabei", name: 7 }), n({ art: "quatsch", name: "Eve" }), n({ stufe: "eskalativ" }), n(null), n(5),
    { ...dabei("Eve", 10), event: "open" }, { ...dabei("Eve", 10), id: 5 }, { ...dabei("Eve", 10), time: "jetzt" }, dabei("Eve", 13 * 3600), null, "x"];
  assert.deepEqual(teamsStand(muell, jetzt).namen, []);
  assert.equal(teamsStand([dabei("<img src=x onerror=alert(1)>", 5)], jetzt).namen[0], "<img src=x onerr", "Namen bleiben Text und werden gekürzt");
  assert.equal(teamsStand(Array.from({ length: 60 }, (_, i) => dabei("Gast " + i, 100 - i)), jetzt).namen.length, SPIELER_MAX, "Die Liste ist begrenzt");
  // Auslosung: gilt für alle, merkt Änderungen danach, „leer“ wischt alles weg
  const los = (teams, alter, z, namen) => n({ art: "los", teams, namen, z }, alter);
  const gelost = [dabei("Anna", 50), dabei("Ben", 40), dabei("Cem", 30), dabei("Dana", 20), los([["Anna", "Dana"], ["Ben", "Cem"]], 10, 0, ["Zielwasser", "  Rerack "])];
  assert.deepEqual(teamsStand(gelost, jetzt), { namen: ["Anna", "Ben", "Cem", "Dana"], teams: [["Anna", "Dana"], ["Ben", "Cem"]], teamnamen: ["Zielwasser", "Rerack"], geaendert: false });
  // Teamnamen: fehlen sie oder taugen sie nicht, heißen die Teams einfach durchnummeriert
  for (const namen of [undefined, "x", ["Zielwasser"], ["Zielwasser", ""], ["Zielwasser", 5], ["Zielwasser", "zielwasser"], ["a", "b", "c"]])
    assert.deepEqual(teamsStand([los([["Anna", "Dana"], ["Ben", "Cem"]], 10, 0, namen)], jetzt).teamnamen, ["Team 1", "Team 2"], `Teamnamen ${JSON.stringify(namen)}`);
  assert.equal(teamsStand([los([["Anna"], ["Ben"]], 10, 0, ["x".repeat(50), "<b>y</b>"])], jetzt).teamnamen[0].length, TEAMNAME_LAENGE);
  assert.equal(teamsStand([...gelost, dabei("Eve", 5)], jetzt).geaendert, true, "Nachzügler");
  assert.equal(teamsStand([...gelost, raus("Ben", 5)], jetzt).geaendert, true, "Abgang");
  assert.equal(teamsStand([...gelost, raus("Ben", 5), dabei("ben", 4)], jetzt).geaendert, false);
  assert.deepEqual(teamsStand([...gelost, los([["Anna", "Ben"], ["Cem", "Dana"]], 5)], jetzt).teams, [["Anna", "Ben"], ["Cem", "Dana"]], "Die neueste Auslosung gilt");
  assert.deepEqual(teamsStand([...gelost, n({ art: "leer" }, 5), dabei("Finn", 2)], jetzt), { namen: ["Finn"], teams: null, teamnamen: null, geaendert: false });
  for (const kaputt of [[["Anna"]], "x", [["Anna"], "Ben"], [["Anna"], []], [["Anna", "anna"], ["Ben"]], [["A", "B", "C", "D", "E"], ["F"]], Array.from({ length: 41 }, (_, i) => ["T" + i])])
    assert.equal(teamsStand([los(kaputt, 5)], jetzt).teams, null, `Auslosung ${JSON.stringify(kaputt).slice(0, 60)}`);

  // Teams losen: jeder genau einmal, Teams so gleich wie möglich, niemand allein, solange es anders geht
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8, 9].map(s => teamAnzahl(s, 2)), [2, 2, 2, 2, 3, 3, 4, 4]);
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => teamAnzahl(s, 3)), [2, 2, 2, 2, 2, 3, 3, 3, 4]);
  for (const groesse of [2, 3]) for (let spieler = 2; spieler <= SPIELER_MAX; spieler++) {
    const namen = Array.from({ length: spieler }, (_, i) => "Spieler " + i), teams = losen(namen, groesse), laengen = teams.map(team => team.length);
    assert.deepEqual(teams.flat().sort(), [...namen].sort(), "Jeder genau einmal");
    assert.ok(Math.max(...laengen) - Math.min(...laengen) <= 1, `Ungleiche Teams bei ${spieler} Spielern`);
    assert.ok(Math.max(...laengen) <= 3 && (spieler < 4 || Math.min(...laengen) >= 2), `Teamgrößen ${laengen} bei ${spieler} Spielern zu ${groesse}`);
    assert.ok(tischEreignis(n({ art: "los", teams }), jetzt), "Jede eigene Auslosung muss die Prüfung bestehen");
  }
  assert.deepEqual(losen(["a", "b", "c", "d"], 2, () => 0), losen(["a", "b", "c", "d"], 2, () => 0), "Gleicher Zufall, gleiche Teams");
  // Teamnamen: genug für die größte Runde, jeder gültig und keiner doppelt; im Turnierplan steht dahinter, wer drin ist
  assert.ok(TEAMNAMEN.length >= SPIELER_MAX / 2, "Zu wenige Teamnamen für 40 Spieler in 2er-Teams");
  for (const name of TEAMNAMEN) assert.equal(gueltigerName(name, TEAMNAME_LAENGE), name, `Teamname „${name}“ ist zu lang oder hat Leerraum am Rand`);
  assert.equal(new Set(TEAMNAMEN.map(name => name.toLowerCase())).size, TEAMNAMEN.length, "Doppelter Teamname");
  assert.equal(teamName("Zielwasser", ["Anna"]), "Zielwasser (Anna)");
  assert.equal(teamName("Zielwasser", ["Anna", "Ben"]), "Zielwasser (Anna & Ben)");
  assert.equal(teamName("Zielwasser", ["Anna", "Ben", "Cem"]), "Zielwasser (Anna, Ben & Cem)");
  assert.deepEqual(teamTeile("Zielwasser (Anna, Ben & Cem)"), ["Zielwasser", "Anna, Ben & Cem"]);
  assert.deepEqual(teamTeile("Zielwasser (A (b) & C)"), ["Zielwasser", "A (b) & C"]);
  assert.deepEqual(teamTeile("Pongstars"), ["Pongstars", ""], "Von Hand eingetragene Teams bleiben, wie sie sind");
  // Der längste mögliche Name passt noch in den geteilten Turnierplan
  const lang = teamName("x".repeat(TEAMNAME_LAENGE), ["y".repeat(NAME_LAENGE), "z".repeat(NAME_LAENGE), "w".repeat(NAME_LAENGE)]);
  assert.ok(gueltigesTurnier(neuesTurnier([lang, "Team B"])), `Zu lang für den Turnierplan: ${lang.length} Zeichen`);

  // Geteilter Turnierplan: Der neueste gültige gilt, auch „gelöscht“; Kaputtes kommt nicht durch
  const plan = neuesTurnier(["Anna & Ben", "Cem & Dana", "Eve & Finn"]);
  const turnier = (t, alter, z) => n({ art: "turnier", t, z }, alter);
  assert.equal(turnierStand([], jetzt), null);
  assert.deepEqual(turnierStand([turnier(plan, 30, 1)], jetzt), { art: "turnier", zeit: sek - 30, z: 1, t: plan });
  const weiter = setzeSieger(plan, 0, 1, "Cem & Dana");
  assert.deepEqual(turnierStand([turnier(weiter, 10, 5), turnier(plan, 30, 9), dabei("Anna", 1)], jetzt).t, weiter, "Der neueste Plan gilt, nicht die letzte Zeile");
  assert.deepEqual(turnierStand([turnier(weiter, 10, 5), turnier(plan, 10, 4)], jetzt).t, weiter, "Gleiche Sekunde: der höhere Zähler");
  assert.equal(turnierStand([turnier(plan, 30), turnier(null, 10)], jetzt).t, null, "Gelöscht gilt für alle");
  assert.equal(turnierStand([turnier(plan, 13 * 3600)], jetzt), null);
  assert.deepEqual(gueltigesTurnier(JSON.parse(JSON.stringify(weiter))), weiter);
  assert.deepEqual(gueltigesTurnier({ ...plan, tipps: { "0-1": "Cem & Dana", "__proto__": "x", "9-999": "y", "0-0": 7 } }).tipps, { "0-1": "Cem & Dana" });
  for (const kaputt of [undefined, "x", {}, { runde1: [] }, { runde1: [["a", "b"], ["c", "d"], ["e", null]] }, { runde1: [["a", "a"]] }, { runde1: [[null, "a"]] }, { runde1: [["a"]] },
    { runde1: [["a", 5]] }, { runde1: [["a", "x".repeat(81)]] }, { runde1: [["a", null]] }])
    assert.equal(gueltigesTurnier(kaputt), null, `Turnier ${JSON.stringify(kaputt)?.slice(0, 50)}`);
  for (let teams = 2; teams <= 32; teams++) assert.ok(gueltigesTurnier(neuesTurnier(Array.from({ length: teams }, (_, i) => "Team " + i))), `Eigenes Turnier mit ${teams} Teams`);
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
