// Alle Karten von Davids Bierpong.
//
// Karte ändern: Text zwischen den Anführungszeichen bearbeiten.
// Karte hinzufügen: eine neue Zeile nach dem Muster  ["Titel", "Was passiert."],  einfügen.
// Karte löschen: die ganze Zeile entfernen.
//
// Schlücke stehen als Zahl in geschweiften Klammern: {2} wird auf der Karte zu „2 Schlücke“, {1} zu „einen Schluck“.
// Der Härtegrad rechnet diese Zahlen um: entspannt die Hälfte, eskalativ das Doppelte.
// Der Satz muss deshalb mit „einen Schluck“ genauso stimmen wie mit „4 Schlücke“.
//
// „Du“ ist, wer den getroffenen Becher trinkt. „Der Werfer“ ist, wer getroffen hat.
// Die vier Kürzel s, t, c, k stecken in den gedruckten QR-Codes und dürfen nicht umbenannt werden.

const KATEGORIEN = {
  s: {
    name: "Schluck",
    symbol: "🍺",
    kurz: "Schlücke verteilen und kassieren",
    karten: [
      ["Verteiler", "Verteile {3} an wen du willst. Aufteilen ist erlaubt."],
      ["Trinkbuddy", "Wähle jemanden aus. Bis zum Spielende trinkt die Person jedes Mal {1} mit, wenn du trinkst."],
      ["Retoure", "Der Werfer trinkt {2}. Treffen hat seinen Preis."],
      ["Trefferprämie", "Alle, die in diesem Spiel schon einen Becher getroffen haben, trinken {1}."],
      ["Prost", "Alle am Tisch stoßen an und trinken {1}, auch die Zuschauer. Wer dabei nicht in die Augen schaut, trinkt noch {1}."],
      ["Schere, Stein, Papier", "Fordere jemanden vom Gegnerteam heraus. Wer verliert, trinkt {2}."],
      ["Doppelt oder nichts", "Wirf sofort einen Ball, er zählt nicht fürs Spiel. Triffst du, trinkt der Werfer {4}. Wenn nicht, trinkst du {2} extra."],
      ["Wette", "Tipp ab, ob der nächste Wurf des Gegnerteams trifft. Liegst du richtig, verteilst du {3}. Liegst du falsch, trinkst du {2}."],
      ["Schulden", "Der Werfer schuldet dir {2}. Wann getrunken wird, bestimmst du, zum Beispiel direkt vor dem nächsten Wurf."],
      ["Nachlegen", "Der Werfer muss beim nächsten Wurf wieder treffen. Sonst trinkt der Werfer {2}."],
      ["Rollentausch", "Diesen Becher trinkt der Werfer, nicht du."],
      ["Randvoll", "Füll einen Becher auf der Seite des Gegnerteams bis zum Rand auf. Den müssen sie austrinken, sobald ihr ihn trefft."],
    ],
  },
  t: {
    name: "Trickshot",
    symbol: "🎯",
    kurz: "Würfe mit Handicap oder Bonus",
    karten: [
      ["Schwache Hand", "Das Gegnerteam wirft seinen nächsten Zug mit der schwachen Hand."],
      ["Blindwurf", "Der Werfer wirft das nächste Mal mit geschlossenen Augen."],
      ["Bonuswurf", "Du darfst sofort einmal werfen, zusätzlich zu eurem normalen Zug. Ein Treffer zählt normal."],
      ["Aufsetzer", "Dein nächster Wurf muss einmal auf dem Tisch aufsetzen, wegschlagen ist verboten. Trifft er, fliegt ein zweiter Becher deiner Wahl raus."],
      ["Fernwurf", "Das Gegnerteam wirft seinen nächsten Zug einen großen Schritt weiter hinten."],
      ["Torwart", "Beim nächsten Zug des Gegnerteams darfst du einen Ball aus der Luft wegschlagen."],
      ["Hinterm Rücken", "Dein nächster Wurf geht hinter dem Rücken durch. Trifft er, trinkt jeder im Gegnerteam {3} extra."],
      ["Rerack", "Dein Team darf einmal in diesem Spiel die Becher des Gegners neu zusammenschieben. Wann, entscheidet ihr."],
      ["Doppelt zählt", "Der nächste Treffer zählt doppelt: Wer getroffen wird, verliert zwei Becher. Den zweiten sucht aus, wer getroffen hat."],
      ["Streuung", "Zieh die Becher deines Teams auseinander. Zwischen allen Bechern ist ab jetzt eine Handbreit Platz."],
      ["Stehaufbecher", "Trink den Becher aus, füll ihn nach und stell ihn zurück. Er ist wieder im Spiel."],
      ["Ansage", "Sag vor deinem nächsten Wurf an, welchen Becher du triffst. Stimmt es, kommt einer eurer Becher zurück auf den Tisch."],
    ],
  },
  c: {
    name: "Duell",
    symbol: "⚔️",
    kurz: "Du gegen den Werfer",
    karten: [
      ["Flip", "Du und der Werfer flippt je einen leeren Becher an der Tischkante. Wer zuerst steht, verteilt {3}."],
      ["Schnellschuss", "Du und der Werfer werft auf drei gleichzeitig je einen Ball. Treffer zählen normal. Trifft nur einer, trinkt der andere {2} extra."],
      ["Münze", "Der Werfer wirft eine Münze oder einen Kronkorken, du sagst an. Liegst du richtig, trinkt der Werfer deinen Becher."],
      ["Aufsetzer-Duell", "Du und der Werfer werft abwechselnd mit Aufsetzer auf einen leeren Becher, du zuerst, je 3 Würfe. Wer zuerst trifft, verteilt {4}. Sonst trinkt ihr beide {1}."],
      ["Becherklau", "Schere, Stein, Papier gegen den Werfer. Gewinnst du, trinkt das Gegnerteam einen seiner eigenen Becher und stellt ihn weg. Verlierst du, trinkst du {2} extra."],
      ["Wetttrinken", "Du und der Werfer trinkt {3} um die Wette. Wer zuerst fertig ist, verteilt {2}."],
      ["Kante", "Du und der Werfer schiebt je einen leeren Becher über den Tisch. Wer näher an der Kante liegen bleibt, gewinnt. Runtergefallen heißt verloren. Der Verlierer trinkt {2}."],
      ["Fänger", "Der Werfer wirft dir einen Ball mit Aufsetzer zu. Fängst du ihn mit einem leeren Becher, trinkt der Werfer {2}. Wenn nicht, trinkst du {2}."],
      ["Hütchen", "Der Werfer versteckt einen Ball unter einem von drei leeren Bechern und mischt. Tippst du richtig, trinkt der Werfer {3}. Wenn nicht, trinkst du {1}."],
      ["Schnapp", "Ein Ball liegt in der Tischmitte. Auf drei greifen du und der Werfer zu. Wer ihn hat, verteilt {2}."],
    ],
  },
  k: {
    name: "Königsbecher",
    symbol: "👑",
    kurz: "Sonderrechte für den, der ihn trinkt",
    karten: [
      ["Königsschuss", "Du wirfst sofort einen Extraball. Trifft er, fliegt ein zweiter Becher deiner Wahl raus."],
      ["Dekret", "Verteile {5}, wie du willst. Wer sich beschwert, bekommt {1} dazu."],
      ["Immunität", "Der nächste Treffer auf deiner Tischseite zählt nicht. Der Becher bleibt stehen, niemand trinkt."],
      ["Enteignung", "Das Gegnerteam nimmt sofort einen seiner Becher vom Tisch und trinkt ihn. Welchen, bestimmst du."],
      ["Königsbonus", "Bis zum Spielende trinkt bei jedem deiner Treffer jeder im Gegnerteam {1} extra."],
      ["Veto", "Du darfst einmal in diesem Spiel eine gezogene Karte für ungültig erklären, deine oder eine fremde."],
      ["Steuern", "Alle außer dir zahlen Steuern, auch die Zuschauer: Jeder trinkt {1}. Wer als Letzter trinkt, zahlt doppelt."],
      ["Thronstreit", "Das Team, das den nächsten Becher trifft, gewinnt den Thron. Beim anderen Team trinkt jeder {2}."],
      ["Kerker", "Bestimme einen Spieler des Gegnerteams. Er setzt den nächsten Zug aus."],
      ["Balldienst", "Bestimme jemanden zum Balldienst. Er oder sie holt dir bis zum Spielende alle Bälle zurück."],
      ["Seitenwechsel", "Beide Teams tauschen die Tischseite und spielen mit den Bechern des anderen weiter."],
    ],
  },
};

// Becher-Dreieck einer Tischseite aus Sicht des Gegners, hinterste Reihe zuerst.
// Daraus ergibt sich auch, wie viele Sticker pro Kategorie gedruckt werden.
const AUFBAU = ["stst", "ckc", "st", "s"];

// Namen für geloste Teams. Jedes Team bekommt beim Auslosen zufällig einen davon, dahinter steht, wer drin ist.
// Ändern, löschen oder ergänzen wie bei den Karten: höchstens 20 Zeichen, keiner doppelt, mindestens 20 Stück.
const TEAMNAMEN = [
  "Thekenhelden", "Die Becherflüsterer", "Team Tresen", "Die Randtreffer", "Schaumkronen", "Die Abpraller", "Zielwasser",
  "Die Nachschenker", "Letzter Becher", "Bechergold", "Die Aufsetzer", "Dritte Halbzeit", "Pfandsammler", "Die Tischkante",
  "Halbvoll", "Halbleer", "Die Ellbogenregel", "Rerack", "Die Zapfhähne", "Kronkorken", "Schluckspechte", "Die Volltreffer",
  "Blindwurf", "Zapfenstreich", "Wurfarm", "Kaltgetränk", "Die Standfesten", "Bierdeckel", "Die Daneben", "Pongstars",
  "Flaschenpost", "Trinkpause",
];

// Die zwei Tischseiten. Der Name steht auf den Becher-Stickern, sein erster Buchstabe im Turnierplan.
// Im Code der Sticker bleibt es bei s=a und s=b, gedruckte Sticker zeigen aber den alten Namen.
const SEITEN = { a: "Hopfen", b: "Malz" };

if (typeof module !== "undefined") module.exports = { KATEGORIEN, AUFBAU, TEAMNAMEN, SEITEN };
