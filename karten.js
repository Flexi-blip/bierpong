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
    kurz: "Schlücke verteilen, verwetten und einsammeln",
    karten: [
      ["Verteiler", "Verteile {3} an wen du willst. Aufteilen ist erlaubt."],
      ["Trinkbuddy", "Wähle jemanden aus. Bis zum Spielende trinkt die Person jedes Mal {1} mit, wenn du trinkst."],
      ["Retoure", "Der Werfer trinkt {2}. Treffen hat seinen Preis."],
      ["Trefferprämie", "Alle, die in diesem Spiel schon einen Becher getroffen haben, trinken {1}."],
      ["Prost", "Alle am Tisch stoßen an und trinken {1}, auch die Zuschauer. Wer dabei nicht in die Augen schaut, trinkt noch {1}."],
      ["Schere, Stein, Papier", "Fordere jemanden vom Gegnerteam heraus. Wer verliert, trinkt {2}."],
      ["Doppelt oder nichts", "Wirf sofort einen Ball, er zählt nicht fürs Spiel. Triffst du, trinkt der Werfer {4}. Wenn nicht, trinkst du {2} extra."],
      ["Wette", "Tipp ab, ob der nächste Wurf des Gegnerteams trifft. Liegst du richtig, verteilst du {3}. Liegst du falsch, trinkst du {2}."],
      ["Schulden", "Der Werfer schuldet dir {2}. Wann er trinkt, bestimmst du, zum Beispiel direkt vor seinem Wurf."],
      ["Nachlegen", "Der Werfer muss nachlegen: Trifft sein nächster Wurf nicht, trinkt er {2}."],
    ],
  },
  t: {
    name: "Trickshot",
    symbol: "🎯",
    kurz: "Würfe mit Handicap oder Bonus",
    karten: [
      ["Schwache Hand", "Das Gegnerteam wirft seinen nächsten Zug mit der schwachen Hand."],
      ["Blindwurf", "Der Werfer macht seinen nächsten Wurf mit geschlossenen Augen."],
      ["Bonuswurf", "Du darfst sofort einmal werfen, zusätzlich zu eurem normalen Zug."],
      ["Aufsetzer", "Dein nächster Wurf muss einmal auf dem Tisch aufsetzen, wegschlagen ist verboten. Trifft er, fliegt ein zweiter Becher deiner Wahl raus."],
      ["Fernwurf", "Das Gegnerteam wirft seinen nächsten Zug einen großen Schritt weiter hinten."],
      ["Torwart", "Beim nächsten Zug des Gegnerteams darfst du einen Ball aus der Luft wegschlagen."],
      ["Hinterm Rücken", "Dein nächster Wurf geht hinter dem Rücken durch. Trifft er, trinkt jeder im Gegnerteam {3} extra."],
      ["Rerack", "Dein Team darf einmal in diesem Spiel die Becher des Gegners neu zusammenschieben. Wann, entscheidet ihr."],
      ["Duell", "Du und der Werfer werft auf drei gleichzeitig je einen Ball. Treffer zählen normal. Trifft nur einer, trinkt der andere {2} extra."],
      ["Ansage", "Sag vor deinem nächsten Wurf an, welchen Becher du triffst. Stimmt es, kommt einer eurer Becher zurück auf den Tisch."],
    ],
  },
  c: {
    name: "Chaos",
    symbol: "🃏",
    kurz: "Regeln, die das Spiel umwerfen",
    karten: [
      ["Neue Regel", "Erfinde eine Regel, die bis zum Spielende für alle gilt, auch für dich. Wer sie bricht, trinkt {1}."],
      ["Stehaufbecher", "Trink den Becher aus, füll ihn nach und stell ihn zurück. Er ist wieder im Spiel."],
      ["Seitenwechsel", "Beide Teams tauschen die Tischseite und spielen mit den Bechern des anderen weiter."],
      ["Verbotenes Wort", "Bestimme ein Wort, das bis zum Spielende verboten ist. Wer es sagt, trinkt {1}."],
      ["Doppelt zählt", "Der nächste Treffer zählt doppelt: Wer getroffen wird, verliert zwei Becher. Den zweiten sucht der Werfer aus."],
      ["Falsche Hand", "Bis zum nächsten Treffer werfen alle Spieler mit der schwachen Hand."],
      ["Becherklau", "Schere, Stein, Papier gegen den Werfer. Gewinnst du, trinkt das Gegnerteam einen seiner eigenen Becher und stellt ihn weg. Verlierst du, trinkst du {2} extra."],
      ["Rollentausch", "Diesen Becher trinkt der Werfer, nicht du."],
      ["Randvoll", "Füll einen Becher auf der Seite des Gegnerteams bis zum Rand auf. Den müssen sie austrinken, sobald ihr ihn trefft."],
      ["Streuung", "Zieh die Becher deines Teams auseinander. Zwischen allen Bechern ist ab jetzt eine Handbreit Platz."],
    ],
  },
  k: {
    name: "Königsbecher",
    symbol: "👑",
    kurz: "Sonderrechte für alle, die ihn trinken",
    karten: [
      ["Königsschuss", "Du wirfst sofort einen Extraball. Trifft er, fliegt ein zweiter Becher deiner Wahl raus."],
      ["Dekret", "Verteile {5}, wie du willst. Wer sich beschwert, bekommt {1} dazu."],
      ["Immunität", "Der nächste Treffer auf deiner Tischseite zählt nicht. Der Becher bleibt stehen, niemand trinkt."],
      ["Enteignung", "Das Gegnerteam nimmt sofort einen seiner Becher vom Tisch und trinkt ihn. Welchen, bestimmst du."],
      ["Königsbonus", "Bis zum Spielende trinkt bei jedem deiner Treffer jeder im Gegnerteam {1} extra."],
      ["Veto", "Du darfst einmal in diesem Spiel eine gezogene Karte für ungültig erklären, deine oder eine fremde. Mach einen Screenshot als Beweis."],
      ["Steuern", "Alle außer dir zahlen Steuern, auch die Zuschauer: Jeder trinkt {1}. Wer als Letzter trinkt, zahlt doppelt."],
      ["Thronstreit", "Das Team, das den nächsten Becher trifft, gewinnt den Thron. Beim anderen Team trinkt jeder {2}."],
      ["Vorkoster", "Bestimme einen Vorkoster. Bis zum Spielende trinkt er oder sie alle Schlücke, die dir eine Karte aufbrummt. Deine Becher trinkst du selbst."],
      ["Balldienst", "Bestimme jemanden zum Balldienst. Er oder sie holt dir bis zum Spielende alle Bälle zurück."],
    ],
  },
};

// Becher-Dreieck einer Tischseite aus Sicht des Gegners, hinterste Reihe zuerst.
// Daraus ergibt sich auch, wie viele Sticker pro Kategorie gedruckt werden.
const AUFBAU = ["stst", "ckc", "st", "s"];

// Karten für alle, die gerade nicht spielen. Sie liegen auf keinem Becher: Zuschauer ziehen sie über die Startseite, eine pro Spiel.
// „Zuschauer“ ist, wer die Karte zieht; „Spieler“ sind die beiden Teams am Tisch.
const ZUSCHAUER = {
  name: "Zuschauer",
  symbol: "👀",
  kurz: "Wetten mit anderen Zuschauern und auf die Spieler",
  karten: [
    ["Siegerwette", "Such dir einen anderen Zuschauer. Jeder tippt auf ein Team, aber nicht auf dasselbe. Wessen Team das Spiel verliert, trinkt {3}."],
    ["Nächster Treffer", "Wette mit einem anderen Zuschauer, welches Team den nächsten Becher trifft. Wer falsch liegt, trinkt {2}."],
    ["Schätzfrage", "Schätz mit einem anderen Zuschauer, wie viele Würfe es bis zum nächsten Treffer braucht. Wer weiter danebenliegt, trinkt {2}."],
    ["Farbtipp", "Tipp mit einem anderen Zuschauer, welche Farbe der nächste getroffene Becher hat. Wer falsch liegt, trinkt {1}."],
    ["Pate", "Such dir einen Spieler aus. Bis zum Spielende gilt: Trifft er oder sie, verteilst du {1}. Trinkt er oder sie einen Becher, trinkst du {1} mit."],
    ["Schiri", "Du bist bis zum Spielende Schiedsrichter und entscheidest jeden Streit. Wer deine Entscheidung anzweifelt, trinkt {1}."],
    ["Dreierserie", "Tipp vor jedem der nächsten drei Würfe: Treffer oder daneben. Für jeden richtigen Tipp verteilst du {1}, für jeden falschen trinkst du {1}."],
    ["Ballholer", "Hol bis zum nächsten Treffer alle Bälle zurück. Danach verteilst du {3} an Zuschauer oder Spieler."],
    ["Hoher Einsatz", "Wette mit einem anderen Zuschauer auf den Sieger des Spiels. Der Einsatz sind {5}. Wer vor Spielende aussteigt, trinkt sofort {2}."],
    ["Letzter Becher", "Tipp, welches Team zuerst nur noch einen Becher stehen hat. Liegst du richtig, verteilst du {2}. Liegst du falsch, trinkst du {2}."],
  ],
};

// Namen für geloste Teams. Jedes Team bekommt beim Auslosen zufällig einen davon, dahinter steht, wer drin ist.
// Ändern, löschen oder ergänzen wie bei den Karten: höchstens 20 Zeichen, keiner doppelt, mindestens 20 Stück.
const TEAMNAMEN = [
  "Hopfenhelden", "Die Becherflüsterer", "Team Tresen", "Die Randtreffer", "Schaumkronen", "Die Abpraller", "Zielwasser",
  "Die Nachschenker", "Letzter Becher", "Bechergold", "Die Aufsetzer", "Dritte Halbzeit", "Pfandsammler", "Die Tischkante",
  "Halbvoll", "Halbleer", "Die Ellbogenregel", "Rerack", "Die Zapfhähne", "Kronkorken", "Schluckspechte", "Die Volltreffer",
  "Blindwurf", "Hopfen und Malz", "Wurfarm", "Kaltgetränk", "Die Standfesten", "Bierdeckel", "Die Daneben", "Pongstars",
  "Flaschenpost", "Trinkpause",
];

if (typeof module !== "undefined") module.exports = { KATEGORIEN, AUFBAU, ZUSCHAUER, TEAMNAMEN };
