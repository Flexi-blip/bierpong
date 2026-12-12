// Selbsttest für Karten und Spiellogik. Aufruf: node test.js
const assert = require("node:assert/strict");
const { KATEGORIEN, AUFBAU, TEAMNAMEN, SEITEN } = require("./karten.js");
const { gueltigesLaufend, laufendOffen, abrechnungsLage, buchAbschnitt, gueltigesBuch, gebucht, tafelStand, postenText, schluckZahl, sorteStand, sortenTreffer, SORTE, gueltigeSorte, zieheKarte, mischen, mischeAufbau, gueltigerAufbau, neuesTurnier, rundenAnzahl, paarung, sieger, zufluss, setzeSieger, STUFEN, gueltigeStufe, kartenText, kategorieAusCode, LOBBY_ZEICHEN, gueltigeLobby, neueLobby, lobbyAusCode, leiterAusCode, qrBild, RUNDEN_DAUER, gueltigeRunde, neuereRunde, rundeAusAntwort, NAME_LAENGE, TEAMNAME_LAENGE, SPIELER_MAX, gueltigerName, gueltigesTurnier, tischEreignis, teamsStand, turnierStand, WETTER_MAX, WETT_ZEITEN, WETT_VORLAUF, WETT_KARENZ, serienFach, wurfStand, neuesKonto, gueltigeKonten, wettenNeu, KESSEL, kesselFarbe, kesselZahl, FELDER, rouletteStand, kesselSchritt, WALZE, automatDreh, automatGewinn, automatFrei, kartenFrei, BLATT, BLATT_FARBEN, KARTEN_EINSATZ_MAX, spielkarte, handWert, bankSpielt, handAusgang, zweiAsse, HAND_ZAHLT, wettAusgang, wettStand, teamAnzahl, losen, teamName, teamTeile, spielstand, naechsterStand, NAECHSTER, siegQuote } = require("./logik.js");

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
  // Die Tischseiten: zwei Namen, im Turnierplan am ersten Buchstaben zu unterscheiden, und kein Teamname, der wie eine Seite klingt
  assert.deepEqual(Object.keys(SEITEN), ["a", "b"]);
  assert.ok(SEITEN.a && SEITEN.b && SEITEN.a[0] !== SEITEN.b[0], "Die Tischseiten brauchen verschiedene Anfangsbuchstaben");
  for (const name of TEAMNAMEN) assert.ok(!Object.values(SEITEN).some(s => name.toLowerCase().includes(s.toLowerCase())), `Teamname „${name}“ klingt wie eine Tischseite`);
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
  // Die Kennung eines Plans überlebt das Teilen, Unsinn als Kennung nicht
  assert.equal(gueltigesTurnier({ ...plan, id: "abc123" }).id, "abc123");
  assert.equal(setzeSieger({ ...plan, id: "abc123" }, 0, 1, "Cem & Dana").id, "abc123");
  for (const kaputt of [undefined, null, 7, "", "ABC", "a b", "x".repeat(13), ["a"], "<b>"]) assert.ok(!("id" in gueltigesTurnier({ ...plan, id: kaputt })), `Plan-Kennung ${JSON.stringify(kaputt)}`);

  // Treffer-Wette auf Zeit: Ein gescannter Becher im Zeitfenster entscheidet, sonst der Ablauf. Niemand tippt ein Ergebnis an.
  const MIN = 60000, t0 = jetzt - 30 * MIN, w = (ab, minuten, ja) => ({ t: t0 + ab, minuten, ja });
  const aus = (wetten, treffer, wann) => wurfStand(wetten, treffer.map(z => t0 + z), t0 + wann).liste.map(e => e.aus);
  assert.deepEqual(wurfStand([], [], jetzt), { serie: 0, liste: [] });
  // „Ein Becher fällt in 1 Minute“: läuft, bis ein Scan kommt oder Zeit und Karenz um sind
  assert.deepEqual(aus([w(0, 1, true)], [], WETT_VORLAUF + MIN + WETT_KARENZ - 1), [null], "Vor Ende der Karenz ist nichts entschieden");
  assert.deepEqual(aus([w(0, 1, true)], [], WETT_VORLAUF + MIN + WETT_KARENZ), [false]);
  assert.deepEqual(aus([w(0, 1, true)], [WETT_VORLAUF], WETT_VORLAUF + 1), [true], "Ein Scan entscheidet sofort");
  assert.deepEqual(aus([w(0, 1, true)], [WETT_VORLAUF + MIN], 10 * MIN), [true], "Letzter Moment zählt noch");
  assert.deepEqual(aus([w(0, 1, true)], [WETT_VORLAUF + MIN + 1], 10 * MIN), [false], "Zu spät gescannt");
  assert.deepEqual(aus([w(0, 1, true)], [WETT_VORLAUF - 1, -5000], 10 * MIN), [false], "Ein Treffer, den man beim Setzen schon gesehen hat, zählt nicht");
  // „Kein Becher fällt“: genau andersherum
  assert.deepEqual(aus([w(0, 2, false)], [], WETT_VORLAUF + 2 * MIN), [null]);
  assert.deepEqual(aus([w(0, 2, false)], [], WETT_VORLAUF + 2 * MIN + WETT_KARENZ), [true]);
  assert.deepEqual(aus([w(0, 2, false)], [WETT_VORLAUF + 5000], WETT_VORLAUF + 6000), [false]);
  // Kommt ein Scan verspätet an, dreht sich die Abrechnung, und alles danach rechnet mit
  const zwei = [w(0, 1, true), w(5 * MIN, 1, true)];
  assert.deepEqual(wurfStand(zwei, [t0 + 5 * MIN + 30000], jetzt).liste.map(e => [e.aus, e.verteilen]), [[false, 0], [true, 3]]);
  assert.deepEqual(wurfStand(zwei, [t0 + 30000, t0 + 5 * MIN + 30000], jetzt), { serie: 2, liste: [
    { ...zwei[0], ab: zwei[0].t + WETT_VORLAUF, bis: zwei[0].t + WETT_VORLAUF + MIN, aus: true, fach: 1, zeit: t0 + 30000, verteilen: 3, trinken: 0 },
    { ...zwei[1], ab: zwei[1].t + WETT_VORLAUF, bis: zwei[1].t + WETT_VORLAUF + MIN, aus: true, fach: 1, zeit: t0 + 5 * MIN + 30000, verteilen: 3, trinken: 0 }] });
  // Entschieden ist eine Wette mit dem Scan oder, ohne Scan, mit dem Ablauf. Danach richtet sich, in welche Abrechnung sie gehört.
  assert.deepEqual(wurfStand([w(0, 1, true), w(5 * MIN, 1, false)], [t0 + 40000, t0 + 30000], jetzt).liste.map(e => e.zeit - t0), [30000, 5 * MIN + WETT_VORLAUF + MIN]);
  // Nur die letzte Wette kann noch laufen. Ältere sind entschieden, auch wenn die Uhr des Handys gerade nichts hergibt
  // (direkt nach dem Öffnen der Seite rechnet es vorsichtig mit „noch keine Zeit vergangen“): Sonst springt die Serie.
  assert.deepEqual(wurfStand([w(0, 2, false), w(5 * MIN, 1, true)], [t0 + 5 * MIN + 30000], 0).liste.map(e => [e.aus, e.verteilen]), [[true, 2], [true, 3]]);
  assert.deepEqual(wurfStand([w(0, 2, false), w(5 * MIN, 1, true)], [], 0).liste.map(e => e.aus), [true, null]);
  // Auszahlung: je kürzer die Zeit, desto mehr für „fällt“, je länger, desto mehr für „fällt nicht“. Verloren kostet 1 oder 2 Schlücke.
  const zahlt = (minuten, ja) => wurfStand([w(0, minuten, ja)], ja ? [t0 + 30000] : [], jetzt).liste[0].verteilen;
  assert.deepEqual([1, 2, 5].map(m => zahlt(m, true)), [3, 2, 1]);
  assert.deepEqual([1, 2, 5].map(m => zahlt(m, false)), [1, 2, 4]);
  assert.deepEqual([true, false].map(ja => wurfStand([w(0, 1, ja)], ja ? [] : [t0 + 30000], jetzt).liste[0]).map(e => [e.aus, e.verteilen, e.trinken]), [[false, 0, 1], [false, 0, 2]]);
  assert.deepEqual(Object.keys(WETT_ZEITEN), ["1", "2", "5"]);
  for (const z of Object.values(WETT_ZEITEN)) for (const schluecke of [z.ja, z.nein]) assert.ok(Number.isInteger(schluecke) && schluecke >= 1);
  // Felix am 11.12.2026: Ein richtig vorhergesagter Treffer muss deutlich mehr bringen. Mit Serie doppelt und dreifach.
  assert.ok(zahlt(1, true) >= 3, "Ein vorhergesagter Treffer muss sich lohnen");
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 40].map(serienFach), [1, 1, 1, 2, 2, 2, 3, 3, 3]);
  const serie = Array.from({ length: 8 }, (_, i) => w(i * 3 * MIN, 1, true)), jedesMal = serie.map(e => e.t + 30000);
  assert.deepEqual(wurfStand(serie, jedesMal, jetzt).liste.map(e => [e.fach, e.verteilen]), [[1, 3], [1, 3], [1, 3], [2, 6], [2, 6], [2, 6], [3, 9], [3, 9]]);
  const riss = wurfStand(serie, jedesMal.filter((_, i) => i !== 4), jetzt);
  assert.deepEqual(riss.liste.map(e => e.fach), [1, 1, 1, 2, 2, 1, 1, 1], "Eine verlorene Wette löscht die Serie");
  assert.equal(riss.serie, 3);
  assert.deepEqual(wurfStand([w(0, 1, true)], [], t0 + 1000).liste[0], { ...w(0, 1, true), ab: t0 + WETT_VORLAUF, bis: t0 + WETT_VORLAUF + MIN, aus: null, fach: 1 }, "Eine laufende Wette hat noch kein Ergebnis");
  // Ein gescannter Becher auf dem Kanal: Es zählen die Zeit des Dienstes und die Tischseite, mehr steht nicht drin
  assert.deepEqual(tischEreignis(n({ art: "treffer", z: 5, zeit: 1, name: "x" }, 20), jetzt), { art: "treffer", zeit: sek - 20, z: 5, s: "", k: "" });
  assert.equal(tischEreignis(n({ art: "treffer" }, 13 * 3600), jetzt), null);
  assert.deepEqual(teamsStand([dabei("Cem", 30), n({ art: "treffer" }, 10)], jetzt).namen, ["Cem"], "Ein Treffer ist keine Anmeldung");

  // Roulette: Der Kessel hat 37 Fächer, nach der Null abwechselnd rot und schwarz, und jede Zahl gehört zu genau einem Dutzend
  assert.deepEqual([...KESSEL].sort((a, b) => a - b), Array.from({ length: 37 }, (_, i) => i));
  assert.deepEqual(KESSEL.filter(z => kesselFarbe(z) === "rot").sort((a, b) => a - b), [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  assert.deepEqual([kesselFarbe(0), kesselFarbe(32), kesselFarbe(15), kesselFarbe(26)], ["gruen", "rot", "schwarz", "schwarz"]);
  for (const z of KESSEL) assert.deepEqual(Object.keys(FELDER).filter(f => FELDER[f].trifft(z)), z === 0 ? ["zero"] : [kesselFarbe(z), z <= 12 ? "d1" : z <= 24 ? "d2" : "d3"], "Felder für " + z);
  for (const f of Object.values(FELDER)) assert.ok(f.name && Number.isInteger(f.verteilen) && f.verteilen >= 1);
  // Die Zahl hängt nur an der Sekunde des Scans, ist für jede Sekunde dieselbe, und alle 37 kommen etwa gleich oft
  const haeufig = new Array(37).fill(0);
  for (let s = 1800000000; s < 1800037000; s++) { const z = kesselZahl(s); assert.ok(Number.isInteger(z) && z >= 0 && z <= 36); haeufig[z]++; }
  assert.ok(Math.min(...haeufig) > 850 && Math.max(...haeufig) < 1150, "Kessel läuft unrund: " + haeufig);
  assert.equal(kesselZahl(1800000000), kesselZahl(1800000000));
  assert.ok(new Set(Array.from({ length: 12 }, (_, i) => kesselZahl(1800000000 + i))).size >= 8, "Aufeinanderfolgende Sekunden geben fast dieselbe Zahl");
  // Abrechnung: Der erste Scan nach dem Vorlauf entscheidet. Bis dahin läuft die Wette, auch über Stunden.
  const r = (wann, feld) => ({ t: t0 + wann, feld }), scan = t0 + WETT_VORLAUF + 5000, gefallen = kesselZahl(Math.floor(scan / 1000));
  const richtig = gefallen === 0 ? "zero" : kesselFarbe(gefallen), falsch = gefallen === 0 ? "rot" : kesselFarbe(gefallen) === "rot" ? "schwarz" : "rot";
  assert.deepEqual(rouletteStand([], [scan]), { liste: [] });
  assert.deepEqual(rouletteStand([r(0, richtig)], []), { liste: [{ ...r(0, richtig), ab: t0 + WETT_VORLAUF, aus: null }] });
  assert.equal(rouletteStand([r(0, richtig)], [t0 + WETT_VORLAUF - 1, t0 - 5000]).liste[0].aus, null, "Ein Scan im Vorlauf dreht den Kessel für diese Wette nicht");
  assert.deepEqual(rouletteStand([r(0, richtig), r(0, falsch)], [scan + 60000, scan, t0]), { liste: [
    { ...r(0, richtig), ab: t0 + WETT_VORLAUF, zahl: gefallen, aus: true, zeit: scan, verteilen: FELDER[richtig].verteilen, trinken: 0 },
    { ...r(0, falsch), ab: t0 + WETT_VORLAUF, zahl: gefallen, aus: false, zeit: scan, verteilen: 0, trinken: 1 }] });
  assert.notEqual(rouletteStand([r(0, richtig)], [t0 + WETT_VORLAUF]).liste[0].aus, null, "Der Scan genau am Ende des Vorlaufs zählt");
  assert.deepEqual(rouletteStand([r(0, richtig), r(MIN, richtig)], [scan]).liste.map(e => e.aus), [true, null], "Jede Wette wartet auf ihren eigenen Scan");

  // Der Kessel dreht für eine Wette erst, wenn jemand hinschaut, auch wenn die Zahl längst feststeht
  {
    const wette = [r(0, richtig)], frueh = t0 + 1000, spaeter = scan + 60000, noch = scan + 120000;
    assert.deepEqual(kesselSchritt(wette, [], 0, { schautZu: true }), { drehen: 0, gesehen: 0 });
    assert.deepEqual(kesselSchritt(wette, [scan], scan, { schautZu: true }), { drehen: 0, gesehen: scan }, "Was schon gezeigt wurde, dreht nicht noch einmal");
    assert.deepEqual(kesselSchritt(wette, [scan], 0, { schautZu: false, live: scan }), { drehen: 0, gesehen: 0 }, "Schaut niemand hin, bleibt der entscheidende Scan verdeckt");
    assert.deepEqual(kesselSchritt(wette, [scan], 0, { schautZu: true }), { drehen: scan, gesehen: 0 }, "Beim Hinschauen dreht er, auch ohne dass der Scan gerade hereinkommt");
    assert.deepEqual(kesselSchritt(wette, [spaeter, frueh, scan, noch], 0, { schautZu: false }), { drehen: 0, gesehen: frueh }, "Ein Scan im Vorlauf entscheidet nichts und steht gleich da");
    assert.deepEqual(kesselSchritt(wette, [spaeter, frueh, scan, noch], frueh, { schautZu: true }), { drehen: scan, gesehen: frueh }, "Gedreht wird auf den Scan, der die Wette entscheidet, nicht auf den neuesten");
    assert.deepEqual(kesselSchritt(wette, [spaeter, frueh, scan, noch], scan, { schautZu: true, nachDrehung: true }), { drehen: 0, gesehen: scan }, "Nach der Drehung bleibt der Kessel auf seiner Zahl");
    assert.deepEqual(kesselSchritt(wette, [spaeter, frueh, scan, noch], scan, { schautZu: true }), { drehen: 0, gesehen: noch }, "Beim nächsten Hinschauen steht der Rest da");
    // Zwei Namen auf einem Handy, zwei entscheidende Scans: erst der frühere, dann der spätere
    const zwei = [r(0, richtig), r(70000, falsch)];
    assert.deepEqual(kesselSchritt(zwei, [scan, noch], 0, { schautZu: true }), { drehen: scan, gesehen: 0 });
    assert.deepEqual(kesselSchritt(zwei, [scan, noch], scan, { schautZu: true, nachDrehung: true }), { drehen: noch, gesehen: scan });
    // Ohne Wette: Ein gerade hereinkommender Scan dreht für Zuschauer, ein alter steht gleich da
    assert.deepEqual(kesselSchritt([], [frueh, scan], frueh, { schautZu: true, live: scan }), { drehen: scan, gesehen: frueh });
    assert.deepEqual(kesselSchritt([], [frueh, scan], frueh, { schautZu: false, live: scan }), { drehen: 0, gesehen: scan });
    assert.deepEqual(kesselSchritt([], [frueh, scan], 0, { schautZu: true }), { drehen: 0, gesehen: scan });
  }

  // Wettkonten aus dem Speicher des Handys: mehrere Namen, nach zwölf Stunden Pause weg, Kaputtes fliegt raus
  const gespeichert = (name, mehr = {}) => ({ name, wetten: [], zuletzt: jetzt - 1000, buch: {}, ...mehr });
  const neu = { seit: jetzt - 1000, automat: { drehs: 0, letzter: null }, karten: { haende: 0, hand: null }, buch: {}, sieger: {}, gemeldet: {} }; // so fängt jedes Konto an
  assert.deepEqual(gueltigeKonten([gespeichert("Anna", { wetten: [w(MIN, 2, false), w(0, 1, true)] }), gespeichert("Ben")], jetzt), [
    { name: "Anna", zuletzt: jetzt - 1000, wetten: [w(0, 1, true), w(MIN, 2, false)], roulette: [], naechster: [], sorte: [], ...neu }, { name: "Ben", zuletzt: jetzt - 1000, wetten: [], roulette: [], naechster: [], sorte: [], ...neu }]);
  assert.deepEqual(gueltigeKonten([gespeichert("Anna"), gespeichert("anna"), gespeichert(" "), gespeichert("Alt", { zuletzt: jetzt - RUNDEN_DAUER }),
    gespeichert(7), null, "x", gespeichert("Ohne", { wetten: "viele" }), { name: "Früher", punkte: 4, serie: 2, zuletzt: jetzt }], jetzt).map(k => k.name), ["Anna"]);
  assert.deepEqual(gueltigeKonten([gespeichert("Anna", { wetten: [w(0, 3, true), w(0, "1", true), w(0, [1], true), w(0, 1, "ja"), { t: "x", minuten: 1, ja: true }, null, 5, { ...w(0, 5, false), mehr: "<b>" }] })], jetzt)[0].wetten, [w(0, 5, false)]);
  assert.deepEqual(gueltigeKonten([gespeichert("Anna", { roulette: [{ t: 9, feld: "d2" }, { t: 5, feld: "rot", mehr: "<b>" }, { t: 1, feld: "lila" }, { t: 1, feld: null }, { t: "x", feld: "rot" }, { t: 1, feld: "toString" }, null, 5] })], jetzt)[0].roulette,
    [{ t: 5, feld: "rot" }, { t: 9, feld: "d2" }], "Roulette-Wetten: sortiert, Unbekanntes fliegt raus");
  assert.deepEqual(gueltigeKonten([gespeichert("Anna", { roulette: "viele" })], jetzt)[0].roulette, []);
  // Automat und Kartenspiel im Speicher: Brauchbares bleibt, Kaputtes fängt bei null an, ohne das Konto mitzureißen
  const voll = { seit: 77, automat: { drehs: 3, letzter: [0, 4, 3], mehr: "<b>" }, karten: { haende: 4, hand: { einsatz: 2, spieler: [11, 7], bank: [5], fertig: false, mehr: 1 } } };
  assert.deepEqual(gueltigeKonten([gespeichert("Anna", voll)], jetzt)[0], { name: "Anna", zuletzt: jetzt - 1000, wetten: [], roulette: [], naechster: [], sorte: [],
    seit: 77, automat: { drehs: 3, letzter: [0, 4, 3] }, karten: { haende: 4, hand: { einsatz: 2, spieler: [11, 7], bank: [5], fertig: false } }, buch: {}, sieger: {}, gemeldet: {} });
  for (const automat of [null, "x", { drehs: -1 }, { drehs: 1.5 }, {}]) assert.deepEqual(gueltigeKonten([gespeichert("Anna", { automat })], jetzt)[0].automat, neu.automat);
  for (const letzter of [[0, 1], [0, 1, 5], [0, 1, "2"], "012", null]) assert.equal(gueltigeKonten([gespeichert("Anna", { automat: { drehs: 1, letzter } })], jetzt)[0].automat.letzter, null);
  for (const hand of [null, "x", { einsatz: 0, spieler: [1, 2], bank: [3], fertig: false }, { einsatz: 4, spieler: [1, 2], bank: [3], fertig: false }, { einsatz: 1, spieler: [1], bank: [3], fertig: false },
    { einsatz: 1, spieler: [1, 52], bank: [3], fertig: false }, { einsatz: 1, spieler: [1, 2], bank: [], fertig: false }, { einsatz: 1, spieler: [1, 2], bank: [3], fertig: "ja" }, { einsatz: 1, spieler: [1, 2.5], bank: [3], fertig: true }])
    assert.deepEqual(gueltigeKonten([gespeichert("Anna", { karten: { haende: 2, hand } })], jetzt)[0].karten, { haende: 2, hand: null });
  assert.deepEqual(gueltigeKonten([gespeichert("Anna", { karten: { haende: 1.5, hand: null } })], jetzt)[0].karten, neu.karten);
  // Was schon im Buch steht, ist an der Wette vermerkt und wird kein zweites Mal gebucht
  assert.deepEqual(gueltigeKonten([gespeichert("Anna", { wetten: [{ ...w(0, 1, true), b: true }, { ...w(MIN, 1, true), b: "ja" }] })], jetzt)[0].wetten, [{ ...w(0, 1, true), b: true }, w(MIN, 1, true)]);
  // Ein Konto von vor der Abrechnung (mit Punkten, ohne Buch): Die Punkte fallen weg, und alles, was schon gesetzt war, gilt als gebucht
  assert.deepEqual(gueltigeKonten([{ name: "Alt", basis: 4, gemeldet: 3, wetten: [w(0, 1, true)], roulette: [{ t: 5, feld: "rot" }], sorte: [{ t: 6, k: "s" }], zuletzt: jetzt - 1000, automat: { drehs: 2, punkte: 9, letzter: null }, karten: { punkte: 3, haende: 1, hand: null } }], jetzt)[0],
    { name: "Alt", zuletzt: jetzt - 1000, wetten: [{ ...w(0, 1, true), b: true }], roulette: [{ t: 5, feld: "rot", b: true }], naechster: [], sorte: [{ t: 6, k: "s", b: true }], seit: jetzt - 1000, automat: { drehs: 2, letzter: null }, karten: { haende: 1, hand: null }, buch: {}, sieger: {}, gemeldet: {} });
  // Buch, gebuchte Siegerwetten und Gemeldetes überstehen das Speichern, Kaputtes darin nicht
  const mitBuch = gueltigeKonten([gespeichert("Anna", { buch: { 5000: { treffer: [3, 1], quatsch: [1, 1] }, x: { treffer: [1, 0] } }, sieger: { "plan1|0-0": [5000, 4, 0], "plan1|9": [0, 1, 0], "PLAN|0-0": [0, 1, 0], "plan1|0-1": [0, -1, 0], "plan1|1-0": "x" },
    gemeldet: { 5000: "{}", 6000: 7, y: "{}" } })], jetzt)[0];
  assert.deepEqual([mitBuch.buch, mitBuch.sieger, mitBuch.gemeldet], [{ 5000: { treffer: [3, 1] } }, { "plan1|0-0": [5000, 4, 0] }, { 5000: "{}" }]);

  // Automat: fünf Zeichen auf drei Walzen. Drei Kronen sind der Jackpot, nichts Gleiches kostet einen Schluck.
  const walze = z => WALZE.indexOf(z), fest = (...werte) => { let i = 0; return () => werte[i++ % werte.length]; };
  assert.equal(new Set(WALZE).size, 5);
  assert.deepEqual(automatGewinn([walze("👑"), walze("👑"), walze("👑")]), { verteilen: 10, trinken: 0 });
  assert.deepEqual(automatGewinn([0, 0, 0]), { verteilen: 3, trinken: 0 });
  for (const paar of [[0, 0, 1], [0, 1, 0], [1, 0, 0]]) assert.deepEqual(automatGewinn(paar), { verteilen: 0, trinken: 0 });
  assert.deepEqual(automatGewinn([0, 1, 2]), { verteilen: 0, trinken: 1 });
  assert.deepEqual(automatDreh(fest(0, .5, .999)), [0, 2, 4]);
  for (let i = 0; i < 200; i++) assert.ok(automatDreh().every(x => Number.isInteger(x) && x >= 0 && x < 5));
  // Ein Dreh ist geschenkt, jeder Scan nach dem Eintragen bringt einen dazu, verbrauchte gehen ab
  const dreher = (drehs, seit = 1000) => ({ seit, automat: { drehs, letzter: null } });
  assert.deepEqual([automatFrei(dreher(0), []), automatFrei(dreher(1), []), automatFrei(dreher(0), [999, 1000, 1001, 5000]), automatFrei(dreher(3), [1001, 5000]), automatFrei(dreher(9), [1001])], [1, 0, 3, 0, 0]);
  // Dieselbe Rechnung für die Hände bei 17 und 4, mit eigenem Zähler
  const zocker = (haende, drehs) => ({ seit: 1000, automat: { drehs, letzter: null }, karten: { haende, hand: null } });
  assert.deepEqual([kartenFrei(zocker(0, 5), []), kartenFrei(zocker(1, 0), []), kartenFrei(zocker(1, 0), [1001, 5000]), automatFrei(zocker(1, 0), [1001, 5000])], [1, 0, 2, 3]);

  // 17 und 4: Bildkarten zählen 10, das Ass 11 oder 1. Die Bank zieht bis 17.
  const k = (...namen) => namen.map(name => BLATT.indexOf(name));
  assert.equal(BLATT.length * BLATT_FARBEN.length, 52);
  assert.deepEqual([handWert(k("2", "3")), handWert(k("10", "B")), handWert(k("D", "K")), handWert(k("A", "K")), handWert(k("A", "A")), handWert(k("A", "9", "5")), handWert(k("A", "A", "A", "8")), handWert(k("K", "D", "5")), handWert([])], [5, 20, 20, 21, 12, 15, 21, 25, 0]);
  assert.equal(handWert([BLATT.indexOf("K") + 13, BLATT.indexOf("9") + 39]), 19, "Die Farbe ändert den Wert nicht");
  for (let i = 0; i < 200; i++) { const n = spielkarte(); assert.ok(Number.isInteger(n) && n >= 0 && n < 52); }
  assert.deepEqual(bankSpielt(k("10", "7")), k("10", "7"), "Bei 17 zieht die Bank nicht mehr");
  assert.deepEqual(bankSpielt(k("7"), fest(...["9", "5"].map(name => (BLATT.indexOf(name) + .5) / 52))), k("7", "9", "5"), "16 reicht der Bank nicht");
  for (let i = 0; i < 200; i++) { const b = bankSpielt([spielkarte()]); assert.ok(handWert(b) >= 17 && handWert(b.slice(0, -1)) < 17); }
  assert.deepEqual([[k("K", "9"), k("10", "7")], [k("K", "7"), k("10", "9")], [k("K", "9"), k("10", "9")], [k("K", "D", "5"), k("7")], [k("K", "9"), k("10", "6", "8")], [k("A", "K"), k("10", "7")],
    [k("A", "K"), k("A", "D")], [k("7", "7", "7"), k("A", "K")], [k("7", "7", "7"), k("10", "5", "6")], [k("A", "K"), k("10", "5", "6")]].map(([s, b]) => handAusgang(s, b)),
    ["gewonnen", "verloren", "gleich", "verloren", "gewonnen", "blackjack", "gleich", "verloren", "gleich", "blackjack"]);
  // Zwei Asse gewinnen immer, auch gegen 21 der Bank. Ein drittes Blatt macht daraus eine normale Hand.
  assert.deepEqual([[k("A", "A"), k("10", "7")], [k("A", "A"), k("A", "K")], [k("A", "A"), k("7", "7", "7")], [k("A", "A", "3"), k("10", "7")], [k("A", "A", "3"), k("10", "4")]].map(([s, b]) => handAusgang(s, b)),
    ["asse", "asse", "asse", "verloren", "gewonnen"]);
  assert.deepEqual([zweiAsse(k("A", "A")), zweiAsse([12, 51]), zweiAsse(k("A", "K")), zweiAsse(k("A", "A", "A")), zweiAsse(k("A"))], [true, true, false, false, false]);
  assert.deepEqual(HAND_ZAHLT.asse, HAND_ZAHLT.blackjack);
  assert.deepEqual(Object.keys(HAND_ZAHLT).sort(), ["asse", "blackjack", "gewonnen", "gleich", "verloren"]);
  assert.ok(KARTEN_EINSATZ_MAX >= 1 && HAND_ZAHLT.blackjack > HAND_ZAHLT.gewonnen && HAND_ZAHLT.gewonnen >= 1 && HAND_ZAHLT.verloren === 0 && HAND_ZAHLT.gleich === 0);

  for (const kaputt of [null, undefined, "x", {}, 7]) assert.deepEqual(gueltigeKonten(kaputt, jetzt), []);
  assert.equal(gueltigeKonten(Array.from({ length: 30 }, (_, i) => gespeichert("Gast " + i)), jetzt).length, WETTER_MAX);

  // Siegerwetten auf dem Kanal: Der Name zählt, die erste Wette pro Spiel gilt, abgerechnet wird gegen den letzten Stand des Plans
  const bahn = { ...neuesTurnier(["A", "B", "C", "D"]), id: "plan1" }; // A-D, B-C
  const wette = (name, spiel, team, einsatz, alter, mehr = {}) => n({ art: "wette", name, wette: { plan: "plan1", spiel, team, einsatz, ...mehr.wette }, z: mehr.z, ...mehr.kopf }, alter);
  const nurPunkte = (name, wurf, alter) => n({ art: "wette", name, wurf }, alter); // so meldete eine ältere Fassung der Seite Punkte
  assert.deepEqual(tischEreignis(wette("Anna", "0-0", "A", 3, 20, { z: 4 }), jetzt), { art: "wette", zeit: sek - 20, z: 4, name: "Anna", wette: { plan: "plan1", spiel: "0-0", team: "A", einsatz: 3 } });
  assert.equal(tischEreignis(nurPunkte("Anna", 12, 20), jetzt), null, "Punkte gibt es nicht mehr");
  for (const kaputt of [{ einsatz: 0 }, { einsatz: 6 }, { einsatz: 2.5 }, { einsatz: "3" }, { plan: "" }, { plan: 5 }, { plan: undefined }, { spiel: "0" }, { spiel: 0 }, { spiel: "0-0-0" }, { team: "" }, { team: 5 }, { team: "x".repeat(81) }])
    assert.equal(tischEreignis(wette("Anna", "0-0", "A", 3, 20, { wette: kaputt }), jetzt), null, `Wette ${JSON.stringify(kaputt)}`);
  assert.equal(tischEreignis(wette(" ", "0-0", "A", 3, 20), jetzt), null, "Ohne Namen keine Wette");
  assert.deepEqual(teamsStand([dabei("Cem", 30), wette("Anna", "0-0", "A", 3, 20), nurPunkte("Ben", 5, 10)], jetzt).namen, ["Cem"], "Wer wettet, steht deshalb nicht auf der Spielerliste");

  const offen = [turnier(bahn, 50, 1), wette("Anna", "0-0", "A", 3, 40), wette("anna", "0-0", "D", 5, 30), wette("Ben", "0-0", "D", 2, 35), nurPunkte("Anna", 7, 5)];
  assert.deepEqual(wettStand(offen, jetzt), { wetten: [{ wer: "anna", name: "Anna", zeit: sek - 40, plan: "plan1", spiel: "0-0", team: "A", einsatz: 3, fach: 1, verteilen: 3, gewonnen: null }, { wer: "ben", name: "Ben", zeit: sek - 35, plan: "plan1", spiel: "0-0", team: "D", einsatz: 2, fach: 1, verteilen: 2, gewonnen: null }] },
    "Gesetzt ist gesetzt, und der Name zählt ohne Groß und Klein");
  assert.deepEqual(wettStand([...offen].reverse(), jetzt), wettStand(offen, jetzt), "Die Reihenfolge der Zeilen entscheidet nichts");
  const entschieden = [...offen, turnier(setzeSieger(bahn, 0, 0, "A"), 20, 2)];
  const ausgang = nachrichten => wettStand(nachrichten, jetzt).wetten.map(w => [w.name, w.gewonnen]);
  assert.deepEqual(ausgang(entschieden), [["Anna", true], ["Ben", false]]);
  assert.deepEqual(ausgang([...entschieden, turnier(setzeSieger(bahn, 0, 0, "D"), 10, 3)]), [["Anna", false], ["Ben", true]], "Wird der Sieger korrigiert, dreht sich die Abrechnung");
  const neuerPlan = [...entschieden, turnier({ ...neuesTurnier(["A", "B", "C", "D"]), id: "plan2" }, 10, 3)];
  assert.deepEqual(ausgang(neuerPlan), [["Anna", true], ["Ben", false]], "Ein neues Turnier dreht alte Ergebnisse nicht um");
  assert.deepEqual(ausgang([...neuerPlan, turnier(null, 5, 4)]), [["Anna", true], ["Ben", false]], "Ein gelöschter Plan auch nicht");
  // Der Spielleiter rechnet ab: Was davor gesetzt wurde, zählt nicht mehr. Der Plan bleibt.
  const zurueck = alter => n({ art: "wetten-neu", z: 1 }, alter);
  assert.deepEqual(tischEreignis(zurueck(2), jetzt), { art: "wetten-neu", zeit: sek - 2, z: 1 });
  assert.deepEqual(wettStand([...entschieden, zurueck(2)], jetzt), { wetten: [] }, "Danach sind die Siegerwetten weg");
  assert.deepEqual(wettStand([zurueck(2), ...entschieden].reverse(), jetzt), { wetten: [] }, "Auch hier entscheidet die Reihenfolge der Zeilen nichts");
  assert.deepEqual(ausgang([...entschieden, zurueck(2), wette("Cem", "0-0", "A", 2, 1)]), [["Cem", true]], "Was danach kommt, zählt wieder, und der Plan gilt weiter");
  assert.deepEqual(ausgang([...entschieden, zurueck(45)]), [["Anna", true], ["Ben", false]], "Eine Abrechnung von früher nimmt nichts Späteres weg");
  assert.equal(wettenNeu([zurueck(40), ...entschieden, zurueck(2)], jetzt), (sek - 2) * 1000);
  assert.equal(wettenNeu(entschieden, jetzt), 0);
  assert.deepEqual(gueltigeKonten([neuesKonto("Anna", jetzt), neuesKonto("Ben", jetzt)], jetzt), [neuesKonto("Anna", jetzt), neuesKonto("Ben", jetzt)], "Ein frisches Konto übersteht das Speichern");
  // Was nicht zählen darf: Freilos, fremdes Team, Spiel außerhalb des Plans, Plan ohne oder mit anderer Kennung
  const frei = { ...neuesTurnier(["A", "B", "C"]), id: "plan1" }; // A hat ein Freilos, B-C
  assert.equal(wettAusgang(frei, { spiel: "0-0", team: "A" }), null, "Auf ein Freilos kann niemand wetten");
  assert.equal(wettAusgang(setzeSieger(bahn, 0, 0, "A"), { spiel: "0-0", team: "B" }), null, "Das Team spielt in diesem Spiel nicht");
  for (const spiel of ["0-2", "2-0", "9-99", "1-1"]) assert.equal(wettAusgang(setzeSieger(bahn, 0, 0, "A"), { spiel, team: "A" }), null, `Spiel ${spiel} gibt es nicht`);
  assert.equal(wettAusgang(undefined, { spiel: "0-0", team: "A" }), null);
  const finale = setzeSieger(setzeSieger(setzeSieger(bahn, 0, 0, "A"), 0, 1, "C"), 1, 0, "C");
  assert.equal(wettAusgang(finale, { spiel: "1-0", team: "C" }), true);
  assert.equal(wettAusgang(finale, { spiel: "1-0", team: "A" }), false);
  assert.equal(wettAusgang(setzeSieger(finale, 0, 0, "D"), { spiel: "1-0", team: "A" }), null, "Ändert sich der Weg ins Finale, verfällt die Wette aufs Finale");
  assert.deepEqual(wettStand([turnier(setzeSieger({ ...bahn, id: undefined }, 0, 0, "A"), 20), wette("Anna", "0-0", "A", 3, 40)], jetzt).wetten[0].gewonnen, null, "Plan ohne Kennung: keine Abrechnung");
  assert.equal(wettStand([wette("Alt", "0-0", "A", 3, 13 * 3600)], jetzt).wetten.length, 0, "Nach zwölf Stunden ist alles weg");

  // --- Spielstand: Ein Scan mit Tischseite ist ein Treffer des anderen Teams in dem Spiel, das gerade lief. bahn: A gegen D, dann B gegen C.
  const becher = (s, alter) => n({ art: "treffer", z: 1, ...(s && { s }) }, alter);
  assert.deepEqual(tischEreignis(becher("b", 20), jetzt), { art: "treffer", zeit: sek - 20, z: 1, s: "b", k: "" });
  for (const kaputt of ["c", "A", 1, null, ["a"]]) assert.equal(tischEreignis(n({ art: "treffer", s: kaputt }, 20), jetzt).s, "", `Tischseite ${JSON.stringify(kaputt)}`);
  const partie = [turnier(bahn, 100, 1), becher("b", 90), becher("b", 80), becher("a", 70), becher("", 65), turnier(setzeSieger(bahn, 0, 0, "A"), 60, 2), becher("a", 50), becher("b", 40)];
  const st = spielstand(partie, jetzt);
  // Ein Becher auf Seite b wurde getroffen: Treffer für das erste Team. Nach dem Sieg von A läuft B gegen C. Der Scan ohne Seite zählt nicht.
  assert.deepEqual([...st.stand], [["plan1|0-0", [2, 1]], ["plan1|0-1", [1, 1]]]);
  assert.deepEqual(st.treffer.map(x => [x.zeit / 1000 - sek, x.plan, x.spiel, x.i]), [[-90, "plan1", "0-0", 0], [-80, "plan1", "0-0", 0], [-70, "plan1", "0-0", 1], [-50, "plan1", "0-1", 1], [-40, "plan1", "0-1", 0]]);
  assert.deepEqual(spielstand([...partie].reverse(), jetzt), st, "Die Reihenfolge der Zeilen entscheidet nichts");
  assert.equal(spielstand([becher("a", 50)], jetzt).treffer.length, 0, "Ohne Plan gehört ein Treffer zu keinem Spiel");
  assert.equal(spielstand([turnier({ ...bahn, id: undefined }, 100, 1), becher("a", 50)], jetzt).treffer.length, 0, "Plan ohne Kennung");
  assert.equal(spielstand([turnier(bahn, 100, 1), turnier(null, 60, 2), becher("a", 50)], jetzt).treffer.length, 0, "Gelöschter Plan");
  assert.equal(spielstand([turnier(finale, 100, 1), becher("a", 50)], jetzt).treffer.length, 0, "Nach dem Finale läuft kein Spiel mehr");
  assert.deepEqual([...spielstand([becher("a", 100), turnier(bahn, 100, 1)], jetzt).stand], [["plan1|0-0", [0, 1]]], "In derselben Sekunde gilt erst der Plan, dann der Treffer");

  // --- Nächster Treffer: Der erste Treffer im selben Spiel nach dem Vorlauf entscheidet
  // tipp(alter): ein Tipp, dessen Vorlauf vor „alter“ Sekunden zu Ende war
  const tipp = (alter, i, fach = 1, spiel = "0-0") => ({ t: (sek - alter) * 1000 - WETT_VORLAUF, plan: "plan1", spiel, i, fach });
  // Vorlauf vor 95 s zu Ende: Der Treffer von A vor 90 s entscheidet. Vor 75 s zu Ende: Die Treffer von A vor 90 und 80 s kommen zu früh, D vor 70 s entscheidet.
  const tipps = naechsterStand([tipp(95, 0), tipp(75, 0), tipp(75, 1, 2)], st.treffer, bahn);
  assert.deepEqual(tipps.liste.map(w => [w.aus, w.verteilen, w.trinken, w.verfallen]), [[true, NAECHSTER.verteilen, 0, false], [false, 0, NAECHSTER.trinken, false], [true, 2 * NAECHSTER.verteilen, 0, false]], "Wer auf den Rückstand setzt, gewinnt doppelt");
  assert.deepEqual(tipps.liste.map(w => w.zeit / 1000 - sek), [-90, -70, -70], "Entschieden mit dem Treffer");
  const laeuftNoch = naechsterStand([tipp(10, 0, 1, "0-1")], st.treffer, setzeSieger(bahn, 0, 0, "A")).liste[0];
  assert.deepEqual([laeuftNoch.aus, laeuftNoch.verfallen, laeuftNoch.ab], [null, false, (sek - 10) * 1000], "Noch kein Treffer nach dem Vorlauf: Die Wette läuft");
  // Verfallen: Das Spiel ist entschieden, ein anderer Plan gilt oder das Turnier ist vorbei. Ohne Plan (noch nicht gelesen) bleibt die Wette offen.
  const verfallen = t => naechsterStand([tipp(10, 0)], st.treffer, t).liste[0].verfallen;
  assert.deepEqual([bahn, setzeSieger(bahn, 0, 0, "A"), { ...bahn, id: "plan2" }, finale, null].map(verfallen), [false, true, true, true, false]);
  assert.equal(naechsterStand([tipp(75, 0)], st.treffer, finale).liste[0].aus, false, "Was entschieden ist, bleibt entschieden, auch wenn das Spiel vorbei ist");
  const mitTipps = { ...neuesKonto("Anna", jetzt), naechster: [tipp(30, 1, 2), { ...tipp(5, 0), i: 2 }, { ...tipp(5, 0), plan: "" }, { ...tipp(5, 0), spiel: "x" }, { ...tipp(5, 0), fach: 3 }, { ...tipp(5, 0), t: "jetzt" }, null] };
  assert.deepEqual(gueltigeKonten([mitTipps], jetzt)[0].naechster, [tipp(30, 1, 2)], "Nur brauchbare Tipps überstehen das Speichern");
  assert.deepEqual(gueltigeKonten([{ ...neuesKonto("Alt", jetzt), naechster: undefined }], jetzt)[0].naechster, [], "Ein Konto von vor dieser Wette");

  // --- Nächste Sorte: Der erste gescannte Becher mit Sorte nach dem Vorlauf entscheidet, ohne Turnier und egal sAuf welcher Seite.
  assert.deepEqual(Object.keys(SORTE.verteilen).sort(), Object.keys(KATEGORIEN).sort(), "Jede Sorte hat Schlücke");
  assert.deepEqual(Object.entries(SORTE.verteilen).sort((x, y) => x[1] - y[1]).map(([k]) => k), [..."stck"].sort((x, y) => AUFBAU.join("").split(y).length - AUFBAU.join("").split(x).length), "Je seltener die Sorte im Dreieck, desto mehr Schlücke");
  const sFall = (k, alter, s) => n({ art: "treffer", z: 1, ...(k !== undefined && { k }), ...(s && { s }) }, alter);
  assert.equal(tischEreignis(sFall("t", 20, "a"), jetzt).k, "t");
  for (const kaputt of ["x", "st", "", 1, null, ["s"], "constructor"]) assert.equal(tischEreignis(sFall(kaputt, 20), jetzt).k, "", `Sorte ${JSON.stringify(kaputt)}`);
  // Becher vor 100 s (Trickshot), vor 60 s ohne Sorte, vor 50 s (König), vor 20 s (Schluck)
  const sFolge = sortenTreffer([sFall("s", 20), sFall("k", 50, "b"), sFall(undefined, 60), sFall("t", 100), n({ art: "leer" }, 55)], jetzt);
  assert.deepEqual(sFolge, [{ zeit: (sek - 100) * 1000, k: "t" }, { zeit: (sek - 50) * 1000, k: "k" }, { zeit: (sek - 20) * 1000, k: "s" }], "Nur Becher mit Sorte, der Reihe nach");
  // sAuf(alter, k): ein Tipp, dessen Vorlauf vor „alter“ Sekunden zu Ende war
  const sAuf = (alter, k) => ({ t: (sek - alter) * 1000 - WETT_VORLAUF, k });
  const sStand = sorteStand([sAuf(120, "t"), sAuf(70, "k"), sAuf(70, "s"), sAuf(50, "k"), sAuf(49, "s"), sAuf(10, "c")], sFolge);
  assert.deepEqual(sStand.liste.map(w => [w.aus, w.gefallen, w.verteilen, w.trinken, w.zeit && w.zeit / 1000 - sek]), [
    [true, "t", 2, 0, -100],         // Trickshot gesagt, Trickshot fällt
    [true, "k", 5, 0, -50],          // der Becher ohne Sorte dazwischen entscheidet nichts
    [false, "k", 0, 1, -50],         // Schluck gesagt, der Königsbecher fällt
    [true, "k", 5, 0, -50],          // genau mit dem Ende des Vorlaufs gescannt: zählt
    [true, "s", 1, 0, -20],          // eine Sekunde zu spät für den Königsbecher: Der nächste Becher zählt
    [null, undefined, undefined, undefined, undefined], // noch kein Becher gefallen
  ]);
  assert.deepEqual(["entspannt", "normal", "eskalativ"].map(s => [1, 3, 4].map(z => schluckZahl(z, s))), [[1, 2, 2], [1, 3, 4], [2, 6, 8]], "Schlücke nach Härtegrad, wie auf den Karten");
  assert.deepEqual(sorteStand([sAuf(-3, "s")], sFolge).liste[0].aus, null, "Im Vorlauf gescannt zählt nicht");
  const sKonto = { ...neuesKonto("Anna", jetzt), sorte: [sAuf(5, "k"), { ...sAuf(5, "s"), k: "x" }, { ...sAuf(5, "s"), t: "jetzt" }, { k: "s" }, null, sAuf(30, "c")] };
  assert.deepEqual(gueltigeKonten([sKonto], jetzt)[0].sorte, [sAuf(30, "c"), sAuf(5, "k")], "Nur ganze Tipps überstehen das Speichern, nach der Zeit sortiert");
  assert.deepEqual(gueltigeKonten([{ ...neuesKonto("Alt", jetzt), sorte: undefined }], jetzt)[0].sorte, [], "Ein Konto von vor dieser Wette");

  // --- Siegerwette mit Quote: Es zählt der Stand in dem Moment, als gesetzt wurde
  assert.deepEqual([-5, -4, -3, -2, -1, 0, 1, 2, 5].map(siegQuote), [3, 3, 2, 2, 1, 1, 1, .5, .5]);
  // Cem setzt vor dem ersten Treffer. Dann führt A mit 2:0, und Anna setzt auf A, Ben auf D.
  const spaet = [turnier(bahn, 100, 1), wette("Cem", "0-0", "A", 3, 95), becher("b", 90), becher("b", 80), wette("Anna", "0-0", "A", 3, 75), wette("Ben", "0-0", "D", 5, 75), becher("a", 70)];
  assert.deepEqual(wettStand(spaet, jetzt).wetten.map(w => [w.name, w.fach, w.verteilen]), [["Cem", 1, 3], ["Anna", .5, 2], ["Ben", 2, 10]]);
  const nachSieg = team => wettStand([...spaet, turnier(setzeSieger(bahn, 0, 0, team), 20, 2)], jetzt).wetten.map(w => [w.name, w.gewonnen, w.verteilen]);
  assert.deepEqual(nachSieg("A"), [["Cem", true, 3], ["Anna", true, 2], ["Ben", false, 10]], "Auf das führende Team gesetzt: die Hälfte verteilen");
  assert.deepEqual(nachSieg("D"), [["Cem", false, 3], ["Anna", false, 2], ["Ben", true, 10]], "Auf den Rückstand gesetzt: das Doppelte verteilen");
  assert.equal(wettStand([...spaet, wette("Dana", "0-0", "D", 1, 80)], jetzt).wetten.find(w => w.name === "Dana").fach, 2, "Ein Treffer in derselben Sekunde zählt schon mit");
  assert.equal(wettStand([...spaet, wette("Eve", "0-0", "B", 2, 75)], jetzt).wetten.find(w => w.name === "Eve").fach, 1, "Ein Team, das in dem Spiel nicht steht, hat keine Quote");

  // --- Runde: Sie endet, wenn ein Spiel seinen Sieger bekommt oder der Spielleiter abrechnet. Der Endstand steht da, bis der nächste Becher getroffen wird.
  {
    const fall = alter => n({ art: "treffer", z: 1 }, alter), ab = alter => (sek - alter) * 1000, lage = nachrichten => abrechnungsLage(nachrichten, jetzt);
    const neu = alter => n({ art: "wetten-neu", z: 1 }, alter);
    assert.deepEqual(lage([]), { schnitte: [], letzter: null, offen: 0, faellig: [] });
    assert.deepEqual(lage([fall(90), fall(80), fall(70), fall(60)]), { schnitte: [], letzter: null, offen: 0, faellig: [] }, "Becher allein beenden keine Runde, auch der dritte nicht");
    // Spielende: Der Spielleiter trägt den Sieger ein. Ein Freilos ist kein Spiel, und ein Plan, der schon mit Sieger ankommt, beendet nichts.
    const sieg = (team, alter, z) => turnier(setzeSieger(bahn, 0, 0, team), alter, z), schluss = { zeit: ab(60), mit: false, grund: "ende", plan: "plan1", spiel: "0-0", sieger: "A", runden: 2 };
    const ende = lage([sieg("A", 60, 2), fall(80), turnier(bahn, 100, 1), fall(90)]);
    assert.deepEqual(ende, { schnitte: [schluss], letzter: schluss, offen: ab(60), faellig: [0] }, "Der Sieger beendet die Runde, egal in welcher Reihenfolge die Zeilen kommen");
    const weiter = lage([turnier(bahn, 100, 1), fall(90), fall(80), sieg("A", 60, 2), fall(50)]);
    assert.deepEqual([weiter.offen, weiter.faellig], [ab(60), []], "Mit dem nächsten Becher ist der Endstand vom Tisch");
    assert.deepEqual(lage([sieg("A", 60, 2)]).schnitte, []);
    assert.deepEqual(lage([turnier(frei, 100, 1), turnier(setzeSieger(frei, 0, 1, "B"), 60, 2)]).schnitte.map(s => s.spiel), ["0-1"]);
    assert.deepEqual(lage([turnier(bahn, 100, 1), sieg("A", 60, 2), turnier({ ...setzeSieger(bahn, 0, 0, "A"), runde1: bahn.runde1 }, 50, 3)]).schnitte.length, 1, "Derselbe Sieger noch einmal gesendet beendet nicht noch eine Runde");
    // Der Spielleiter trägt den Sieger ein und korrigiert ihn gleich: Das ist ein Rundenende.
    const knapp = lage([turnier(bahn, 100, 1), fall(90), fall(80), fall(70), sieg("A", 60, 2), sieg("D", 55, 3)]);
    assert.deepEqual([knapp.schnitte.map(s => [s.grund, s.mit]), knapp.offen, knapp.faellig, knapp.letzter.sieger], [[["ende", false], ["ende", true]], ab(55), [ab(60), 0], "D"]);
    // Mehr als zwei Minuten später oder mit einem Becher dazwischen ist es ein neues
    assert.deepEqual(lage([neu(400), neu(390)]).faellig, [ab(400), 0]);
    assert.deepEqual(lage([neu(400), neu(200)]).faellig, [ab(400)]);
    assert.deepEqual(lage([neu(400), fall(390), neu(380)]).faellig, [ab(400)]);
    assert.deepEqual(lage([fall(90), neu(80), fall(70), fall(60), fall(50)]).faellig, [], "Auch nach dem Abrechnen zählt niemand Becher");
    assert.deepEqual(lage([turnier(bahn, 100, 1), sieg("A", 70, 2), neu(70)]).schnitte.map(s => s.grund), ["ende"], "Dieselbe Sekunde ist ein Rundenende");

    // In welchen Abschnitt wird gebucht? Was vor dem Rundenende entschieden war, steht im Endstand. Was danach kommt oder zu spät, zählt für die nächste Runde.
    assert.deepEqual([ab(80), ab(60), ab(59), Infinity].map(zeit => buchAbschnitt(ende, zeit)), [0, 0, ab(60), ab(60)]);
    assert.deepEqual([ab(80), ab(55)].map(zeit => buchAbschnitt(weiter, zeit)), [ab(60), ab(60)], "Der Endstand steht nicht mehr da: zählt für die nächste Runde");
    assert.deepEqual([ab(80), ab(58), ab(50)].map(zeit => buchAbschnitt(knapp, zeit)), [ab(60), ab(60), ab(55)]);
    assert.equal(buchAbschnitt(lage([]), ab(5)), 0);

    // Das Buch: Abschnitt → Spielart → [verteilen, trinken]. Beides steht einzeln da, nichts wird verrechnet.
    let buch = gebucht({}, 0, "treffer", 3, 0);
    buch = gebucht(gebucht(gebucht(buch, 0, "treffer", 0, 1), 0, "automat", 0, 1), 5000, "sieger", 4, 0);
    assert.deepEqual(buch, { 0: { treffer: [3, 1], automat: [0, 1] }, 5000: { sieger: [4, 0] } });
    assert.equal(gebucht(buch, 0, "karten", 0, 0), buch, "Nichts zu buchen ändert nichts");
    assert.deepEqual(gebucht(buch, 5000, "sieger", -4, 0), { 0: { treffer: [3, 1], automat: [0, 1] } }, "Zurückgenommen: Der leere Abschnitt fällt weg");
    assert.deepEqual(gebucht(buch, 0, "automat", -5, -5), { 0: { treffer: [3, 1] }, 5000: { sieger: [4, 0] } }, "Unter null geht es nicht");
    let viele = {};
    for (let p = 1; p <= 8; p++) viele = gebucht(viele, p * 1000, "sorte", 1, 0);
    assert.deepEqual(Object.keys(viele).map(Number).sort((x, y) => x - y), [3000, 4000, 5000, 6000, 7000, 8000], "Nur die neuesten Abschnitte bleiben");
    assert.deepEqual(gueltigesBuch({ 5: { treffer: [1, 2], quatsch: [1, 1], automat: [0, 0], sorte: [1], sieger: [-1, 0], karten: ["1", 0], roulette: [1.5, 0] }, x: { treffer: [1, 0] }, 7: "nein", 9: {}, "-1": { treffer: [1, 0] } }), { 5: { treffer: [1, 2] } });
    for (const kaputt of [null, undefined, "x", 5, [{ treffer: [1, 0] }]]) assert.deepEqual(gueltigesBuch(kaputt), {});

    // Die Meldung an alle und die Tafel daraus
    const stand = (name, p, posten, alter, z = 1) => n({ art: "stand", name, p, posten, z }, alter), e = (...x) => tischEreignis(stand(...x), jetzt);
    assert.deepEqual(e("Anna", 5000, { treffer: [3, 1], quatsch: [9, 9], automat: [0, 0] }, 20), { art: "stand", zeit: sek - 20, z: 1, name: "Anna", p: 5000, posten: { treffer: [3, 1] }, laeuft: [] });
    // Worauf ein Name gerade setzt, steht mit in der Meldung. Was nicht stimmt, fällt heraus.
    const setzt = [["t", "j2", 1000], ["t", "n5", 1500], ["r", "rot", 2000], ["s", "k", 3000], ["n", "plan1|0-0|1", 4000]];
    const kaputt = [["t", "j3", 5], ["t", "x2", 5], ["r", "lila", 5], ["s", "z", 5], ["n", "plan1|0-0|2", 5], ["n", "PLAN|0-0|1", 5], ["r", "rot", -1], ["r", "rot", "5"], ["r", "rot"], ["q", "rot", 5], "x", null];
    assert.deepEqual(tischEreignis(n({ art: "stand", name: "Anna", p: 0, posten: {}, laeuft: [...kaputt, ...setzt.map(x => [...x, "mehr"])], z: 1 }, 20), jetzt).laeuft, setzt);
    for (const quatsch of [null, undefined, "x", 5, {}]) assert.deepEqual(gueltigesLaufend(quatsch), []);
    assert.equal(gueltigesLaufend(Array(20).fill(["r", "rot", 5])).length, 6);
    // Läuft die Wette noch? Bis ein Becher sie entscheidet oder ihre Zeit um ist.
    {
      const tisch = { becher: [50000], seiten: [{ plan: "plan1", spiel: "0-0", i: 1, zeit: 50000 }], spiel: "plan1|0-0" }, offen = (x, wann, mehr) => laufendOffen(x, { ...tisch, ...mehr }, wann);
      assert.equal(offen(["t", "j2", 60000], 61000), true);
      assert.equal(offen(["t", "n2", 60000], 180000), true, "Bis zur letzten Sekunde");
      assert.equal(offen(["t", "n2", 60000], 180001), false, "Die Zeit ist um");
      assert.equal(offen(["t", "j1", 40000], 61000), false, "Ein Becher fiel ins Fenster");
      assert.equal(offen(["t", "j1", 60000], 61000, { becher: [50000, 130000] }), true, "Ein Becher nach dem Fenster entscheidet nichts");
      assert.deepEqual([50000, 50001].map(ab => offen(["r", "rot", ab], 61000)), [false, true], "Roulette: Der nächste Becher entscheidet");
      assert.deepEqual([50000, 50001].map(ab => offen(["s", "k", ab], 61000)), [false, true]);
      assert.deepEqual([50000, 50001].map(ab => offen(["n", "plan1|0-0|0", ab], 61000)), [false, true], "Nächster Treffer: ein Becher mit Tischseite in diesem Spiel");
      assert.equal(offen(["n", "plan1|0-0|0", 40000], 61000, { seiten: [] }), true, "Ein Becher ohne Tischseite entscheidet ihn nicht");
      assert.deepEqual(["plan1|0-1", "plan2|0-0", null].map(spiel => offen(["n", "plan1|0-0|0", 50001], 61000, { spiel })), [false, false, false], "Das Spiel läuft nicht mehr");
    }
    for (const kaputt of [[" ", 0, {}], ["Anna", -1, {}], ["Anna", 1.5, {}], ["Anna", "5", {}], ["Anna", 0, null], ["Anna", 0, "x"], ["Anna", 0, [1]]]) assert.equal(e(...kaputt, 20), null, `Meldung ${JSON.stringify(kaputt)}`);
    assert.deepEqual(teamsStand([dabei("Cem", 30), stand("Anna", 0, { treffer: [1, 0] }, 20)], jetzt).namen, ["Cem"]);
    const meldungen = [e("Cem", 0, { roulette: [2, 0] }, 50), e("cem", 0, { roulette: [2, 1] }, 40), e("Dana", 0, { automat: [0, 2] }, 45), e("Dana", 5000, { sorte: [1, 0] }, 30), e("Anna", 0, { treffer: [9, 9] }, 10), e("Eve", 0, {}, 10)];
    const eigene = [{ name: "Anna", buch: { 0: { treffer: [3, 0], automat: [0, 1] }, 5000: { treffer: [0, 1] } } }, { name: "Ben", buch: {} }];
    assert.deepEqual(tafelStand(meldungen, eigene, [0]), [
      { name: "Anna", verteilen: 3, trinken: 1, posten: { treffer: [3, 0], automat: [0, 1] } }, // das eigene Buch zählt, nicht die eigene Meldung
      { name: "cem", verteilen: 2, trinken: 1, posten: { roulette: [2, 1] } },                 // die neueste Meldung
      { name: "Dana", verteilen: 0, trinken: 2, posten: { automat: [0, 2] } }]);                // wer nichts hat (Ben, Eve), steht nicht da
    assert.deepEqual(tafelStand([...meldungen].reverse(), eigene, [0]), tafelStand(meldungen, eigene, [0]), "Die Reihenfolge der Meldungen entscheidet nichts");
    assert.deepEqual(tafelStand(meldungen, eigene, [5000, 0]).map(z => [z.name, z.verteilen, z.trinken, postenText(z.posten)]), [["Anna", 3, 2, "Treffer +3 −1, Automat −1"], ["cem", 2, 1, "Roulette +2 −1"], ["Dana", 1, 2, "Sorte +1, Automat −2"]]);
    assert.deepEqual(tafelStand(meldungen, eigene, [7]), []);
    assert.equal(postenText({ automat: [0, 1], treffer: [3, 1], sieger: [4, 0] }), "Treffer +3 −1, Sieger +4, Automat −1");
  }
}

// Gescannter Code: Nur das Kürzel einer bekannten Kategorie zählt, alles andere wird abgelehnt
assert.equal(kategorieAusCode("https://davidpong.de/?k=t", KATEGORIEN), "t");
assert.equal(kategorieAusCode("https://davidpong.de/?p=david", KATEGORIEN), null);
assert.equal(kategorieAusCode("https://davidpong.de/?k=toString", KATEGORIEN), null);
assert.equal(kategorieAusCode("https://davidpong.de/?k=", KATEGORIEN), null);
assert.equal(kategorieAusCode("https://boese.example/?k=s", KATEGORIEN), "s", "Fremde Adresse: Es zählt nur das Kürzel, geöffnet wird die eigene Seite");
assert.equal(kategorieAusCode("javascript:alert(1)//?k=s", KATEGORIEN), null);
assert.equal(kategorieAusCode("WIFI:S:Party;;", KATEGORIEN), null);
assert.equal(kategorieAusCode("", KATEGORIEN), null);

// Aufbau: zehn Becher, nur bekannte Kategorien
// Dreieck mischen: dieselben Becher, dieselbe Form, der König bleibt an seinem Platz. Gemerkt wird nur ein Aufbau, der dazu passt.
{
  const sortiert = reihen => [...reihen.join("")].sort().join(""), wo = reihen => reihen.map(r => r.indexOf("k")).join();
  const gesehen = new Set();
  for (let i = 0; i < 300; i++) {
    const neu = mischeAufbau(AUFBAU);
    assert.deepEqual(neu.map(r => r.length), AUFBAU.map(r => r.length));
    assert.equal(sortiert(neu), sortiert(AUFBAU));
    assert.equal(wo(neu), wo(AUFBAU), "Der König ist gewandert");
    assert.deepEqual(gueltigerAufbau(neu, AUFBAU), neu);
    gesehen.add(neu.join());
  }
  assert.ok(gesehen.size > 50, "Das Mischen bringt kaum verschiedene Dreiecke: " + gesehen.size);
  assert.deepEqual(mischeAufbau(AUFBAU, () => 0.999), mischeAufbau(AUFBAU, () => 0.999), "Gleicher Zufall, gleiches Dreieck");
  assert.deepEqual(mischeAufbau(["k"]), ["k"]);
  const mitte = AUFBAU.findIndex(r => r.includes("k"));
  for (const kaputt of [null, "stst", 5, {}, [], AUFBAU.slice(1), [...AUFBAU, "s"], AUFBAU.map(r => r.replaceAll("t", "s")), AUFBAU.map(r => r + "s"), AUFBAU.map(r => [...r]),
    AUFBAU.map((r, i) => i === mitte ? [...r].reverse().join("").replace("k", "c").replace("c", "k") : r), AUFBAU.map((r, i) => i === 0 ? "<b>" + r.slice(3) : r)])
    assert.equal(gueltigerAufbau(kaputt, AUFBAU), null, "Angenommen: " + JSON.stringify(kaputt));
}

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
{
  // Der Baum zeichnet Linien nur von echten Spielen. Fünf Teams: drei Freilose, ein Spiel (D-E) in der ersten Runde.
  const fuenf = neuesTurnier(["A", "B", "C", "D", "E"]);
  assert.deepEqual(zufluss(fuenf, 0, 3), [false, false], "In die erste Runde führt keine Linie");
  assert.deepEqual(zufluss(fuenf, 1, 0), [false, false], "A und B kommen per Freilos, nicht aus einem Spiel");
  assert.deepEqual(zufluss(fuenf, 1, 1), [false, true], "C kommt per Freilos, der Gegner aus D-E");
  assert.deepEqual(zufluss(fuenf, 2, 0), [true, true], "Ins Finale führen immer zwei Spiele");
  const acht = neuesTurnier(["A", "B", "C", "D", "E", "F", "G", "H"]);
  for (const m of [0, 1]) assert.deepEqual(zufluss(acht, 1, m), [true, true]);
}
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

// Lobby: Der Code ist sechs Zeichen lang, ohne verwechselbare Zeichen, und kommt aus Links mit ?l=
{
  assert.equal(LOBBY_ZEICHEN.length, 31);
  for (const verwechselbar of "0O1IL") assert.ok(!LOBBY_ZEICHEN.includes(verwechselbar), verwechselbar + " gehört nicht in einen Lobby-Code");
  assert.equal(gueltigeLobby("K7M2QP"), "K7M2QP");
  assert.equal(gueltigeLobby(" k7m2qp "), "K7M2QP", "Klein getippt und mit Leerzeichen gilt auch");
  for (const kaputt of ["", "K7M2Q", "K7M2QPX", "K7M2Q0", "K7M2QO", "K7M2Q1", "K7M-QP", "K7M2QÄ", null, undefined, 123456, ["K7M2QP"]]) assert.equal(gueltigeLobby(kaputt), "", `Lobby ${JSON.stringify(kaputt)}`);
  let i = 0;
  assert.equal(neueLobby(() => [0, 0.5, 0.999999, 0.1, 0.2, 0.3][i++]), "AS9DGK");
  for (let n = 0; n < 200; n++) { const code = neueLobby(); assert.equal(gueltigeLobby(code), code); }
  assert.equal(lobbyAusCode("https://davidpong.de/?l=K7M2QP"), "K7M2QP");
  // Nur der Spielleiter-Sticker macht zum Spielleiter: Lobby-Link auf die Spielleiter-Seite
  assert.equal(leiterAusCode("https://davidpong.de/?p=spielleiter&l=k7m2qp"), "K7M2QP");
  for (const kein of ["https://davidpong.de/?l=K7M2QP", "https://davidpong.de/?k=s&l=K7M2QP", "https://davidpong.de/?p=teams&l=K7M2QP", "https://davidpong.de/?p=spielleiter", "https://davidpong.de/?p=spielleiter&l=nix", "spielleiter", ""])
    assert.equal(leiterAusCode(kein), "", "Kein Spielleiter-Sticker: " + kein);
  assert.equal(lobbyAusCode("https://davidpong.de/?k=s&l=k7m2qp"), "", "Aufgeklebte Becher-Sticker bringen niemanden in eine Lobby, auch aus dem alten Druck");
  assert.equal(lobbyAusCode("https://davidpong.de/?k=s&s=a&l=K7M2QP"), "");
  assert.equal(lobbyAusCode("https://davidpong.de/?p=david&l=K7M2QP"), "", "Die Geschenkkarte auch nicht");
  assert.equal(lobbyAusCode("https://davidpong.de/?p=spielleiter&l=K7M2QP"), "K7M2QP", "Der Spielleiter-Sticker gehört zu seiner Lobby");
  assert.equal(kategorieAusCode("https://davidpong.de/?k=s&l=K7M2QP", KATEGORIEN), "s");
  for (const ohne of ["https://davidpong.de/", "https://davidpong.de/?k=s", "https://davidpong.de/?l=zu-kurz", "javascript:alert(1)//?l=K7M2QP", "K7M2QP", ""]) assert.equal(lobbyAusCode(ohne), "", `Lobby aus ${ohne}`);

  // Der erzeugte QR-Code wird mit dem Leser der Seite wieder gelesen: Was die Seite druckt, muss ein Handy lesen können
  const qrcode = require("./fremd/qrcode.js"), jsQR = require("./fremd/jsqr.js");
  for (const [adresse, korrektur] of [["https://davidpong.de/?l=K7M2QP", "M"], ["https://davidpong.de/?k=s&l=K7M2QP", "Q"], ["https://davidpong.de/?p=spielleiter&l=K7M2QP", "Q"]]) {
    const svg = qrBild(adresse, qrcode, korrektur), n = Number(svg.match(/viewBox="0 0 (\d+) \1"/)[1]), px = 4;
    const bild = new Uint8ClampedArray(n * px * n * px * 4).fill(255);
    for (const [, x, y] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g))
      for (let dy = 0; dy < px; dy++) for (let dx = 0; dx < px; dx++) bild.set([0, 0, 0, 255], ((y * px + dy) * n * px + x * px + dx) * 4);
    assert.equal(jsQR(bild, n * px, n * px)?.data, adresse, "QR-Code liest sich nicht zurück: " + adresse);
    assert.ok(n <= 41, `QR-Code für ${adresse} ist mit ${n} Modulen zu fein für einen Becher-Sticker`);
  }
}

// Offline-Liste: Der Service Worker kennt genau die Dateien, die die Seite braucht
{
  const fs = require("node:fs"), path = require("node:path");
  const liste = JSON.parse(fs.readFileSync(path.join(__dirname, "sw.js"), "utf8").match(/const DATEIEN = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]$/, "]"));
  const nurZumBauen = /^(\.git|\.nojekyll|README\.md|test\.js|sw\.js|schrift\/OFL\.txt|fremd\/jsqr-LICENSE\.txt|\.DS_Store|server\/)/;
  const vorhanden = fs.readdirSync(__dirname, { recursive: true, withFileTypes: true })
    .filter(eintrag => eintrag.isFile())
    .map(eintrag => path.relative(__dirname, path.join(eintrag.parentPath, eintrag.name)).split(path.sep).join("/"))
    .filter(datei => !nurZumBauen.test(datei))
    .map(datei => datei === "index.html" ? "./" : datei);
  assert.deepEqual([...liste].sort(), vorhanden.sort(), "sw.js und die Dateien im Ordner passen nicht zusammen");

  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "manifest.webmanifest"), "utf8"));
  for (const icon of manifest.icons) assert.ok(liste.includes(icon.src), `Icon ${icon.src} fehlt offline`);
}

// --- Wer hat geworfen? Tischseite aus dem Sticker, laufendes Spiel aus dem Plan, Name auf der Karte
{
  const { gueltigeSeite, seiteAusCode, laufendesSpiel, werferName, mitWerfer, teamName } = require("./logik.js");
  assert.equal(seiteAusCode("https://davidpong.de/?k=t&s=a&l=K7M2QP"), "a");
  assert.equal(seiteAusCode("https://davidpong.de/?k=t&s=b"), "b");
  for (const kein of ["https://davidpong.de/?k=t&l=K7M2QP", "https://davidpong.de/?k=t&s=c", "https://davidpong.de/?k=t&s=A", "https://davidpong.de/?k=t&s=ab", "kein Link", ""]) assert.equal(seiteAusCode(kein), "", "Keine Tischseite: " + kein);
  assert.deepEqual(["a", "b", "A", "", null, undefined, 0, "constructor"].map(gueltigeSeite), ["a", "b", "", "", "", "", "", ""]);

  const vier = ["Alpha (Anna & Ben)", "Beta (Cem & Dana)", "Gamma (Emi, Finn & Gus)", "Delta"];
  let plan = neuesTurnier(vier);
  const erstes = laufendesSpiel(plan);
  assert.deepEqual([erstes.r, erstes.m, erstes.teams], [0, 0, plan.runde1[0]], "Das erste offene Spiel läuft");
  plan = setzeSieger(plan, 0, 0, plan.runde1[0][0]);
  assert.deepEqual([laufendesSpiel(plan).r, laufendesSpiel(plan).m], [0, 1], "Nach dem ersten Sieger läuft das zweite Spiel");
  plan = setzeSieger(plan, 0, 1, plan.runde1[1][1]);
  assert.deepEqual(laufendesSpiel(plan), { r: 1, m: 0, teams: [plan.runde1[0][0], plan.runde1[1][1]] }, "Dann das Finale, das obere Team zuerst");
  plan = setzeSieger(plan, 1, 0, plan.runde1[0][0]);
  assert.equal(laufendesSpiel(plan), null, "Nach dem Finale läuft nichts mehr");
  // Freilos: kein Spiel. Bei drei Teams läuft zuerst das eine echte Spiel der ersten Runde.
  const drei = neuesTurnier(vier.slice(0, 3)), mitFreilos = laufendesSpiel(drei);
  assert.ok(mitFreilos.r === 0 && mitFreilos.teams.every(name => name !== null), "Ein Freilos gilt als laufendes Spiel");
  for (const kaputt of [null, undefined, {}, { runde1: "kaputt" }, { runde1: [] }, "x", 5]) assert.equal(laufendesSpiel(kaputt), null);

  const spiel = { r: 0, m: 0, teams: ["Alpha (Anna & Ben)", "Gamma (Emi, Finn & Gus)"] };
  // Seite A wurde getroffen: geworfen hat das zweite Team, und umgekehrt
  assert.deepEqual([0, 0.34, 0.67, 0.999, 1].map(z => werferName(spiel, "a", () => z)), ["Emi", "Finn", "Gus", "Gus", "Gus"]);
  assert.deepEqual([0, 0.5].map(z => werferName(spiel, "b", () => z)), ["Anna", "Ben"]);
  assert.equal(werferName({ teams: ["Solo (Ina)", "Delta"] }, "b", () => 0), "Ina");
  assert.equal(werferName({ teams: ["Solo (Ina)", "Delta"] }, "a", () => 0), "", "Team ohne Mitglieder im Namen");
  for (const [s, seite] of [[spiel, ""], [spiel, "c"], [spiel, undefined], [null, "a"], [{}, "a"], [{ teams: "x" }, "a"]]) assert.equal(werferName(s, seite, () => 0), "");
  assert.equal(werferName({ teams: [teamName("Rerack", ["Cem", "Dana"]), "x"] }, "b", () => 0.5), "Dana", "Passt zu teamName");

  assert.equal(mitWerfer("Der Werfer trinkt. Dann trinkt der Werfer noch mal, gegen den Werfer, mit dem Werfer.", "Emi"), "Emi trinkt. Dann trinkt Emi noch mal, gegen Emi, mit Emi.");
  assert.equal(mitWerfer("Der Werfer trinkt.", ""), "Der Werfer trinkt.");
  assert.equal(mitWerfer("Der Werfer trinkt.", "$& $1"), "$& $1 trinkt.", "Der Name ist Text, kein Ersetzungsmuster");
  // Jede Karte, die den Werfer nennt, kommt mit Namen ohne das Wort aus und ohne „er“ oder „sein“, das auf ihn zeigt
  let mitWerferKarten = 0;
  for (const sorte of Object.values(KATEGORIEN)) for (const [titel, text] of sorte.karten) {
    if (!/Werfer/.test(text)) continue;
    mitWerferKarten++;
    const fertig = mitWerfer(kartenText(text, "normal"), "Maximilian-Alexander");
    assert.ok(!/Werfer/.test(fertig) && fertig.includes("Maximilian-Alexander"), `„${titel}“ nennt den Werfer in einer Form, die nicht ersetzt wird`);
    assert.ok(!/\b(trinkt er|er trinkt|seinen? nächste|seinem Wurf|sein nächster)\b/.test(text), `„${titel}“ spricht vom Werfer als „er“`);
    assert.ok(fertig.length <= 215, `„${titel}“ wird mit langem Namen zu lang (${fertig.length} Zeichen)`);
  }
  assert.equal(mitWerferKarten, 16);
}

console.log("Alles in Ordnung.");
