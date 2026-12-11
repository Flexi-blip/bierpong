// Alle Karten von Davids Bierpong.
//
// Karte ändern: Text zwischen den Anführungszeichen bearbeiten.
// Karte hinzufügen: eine neue Zeile nach dem Muster  ["Titel", "Was passiert."],  einfügen.
// Karte löschen: die ganze Zeile entfernen.
//
// „Du“ ist, wer den getroffenen Becher trinkt. „Der Werfer“ ist, wer getroffen hat.
// Die vier Kürzel s, t, c, k stecken in den gedruckten QR-Codes und dürfen nicht umbenannt werden.

const KATEGORIEN = {
  s: {
    name: "Schluck",
    symbol: "🍺",
    kurz: "Schlücke verteilen und einsammeln",
    karten: [
      ["Verteiler", "Verteile 3 Schlücke an wen du willst. Du darfst sie auch aufteilen."],
      ["Trinkbuddy", "Wähle jemanden aus. Bis zum Spielende trinkt die Person jedes Mal mit, wenn du trinkst."],
      ["Geteiltes Leid", "Der Werfer trinkt einen Schluck mit dir mit."],
      ["Trefferprämie", "Alle, die in diesem Spiel schon einen Becher getroffen haben, trinken einen Schluck."],
      ["Prost", "Alle am Tisch stoßen an und trinken einen Schluck, auch die Zuschauer."],
      ["Schere, Stein, Papier", "Fordere jemanden vom Gegnerteam heraus. Wer verliert, trinkt 2 Schlücke."],
      ["Küken", "Die jüngste Person am Tisch trinkt 2 Schlücke."],
      ["Kategorie", "Nenne eine Kategorie, zum Beispiel Automarken. Reihum sagt jeder einen Begriff. Wer hängt oder etwas wiederholt, trinkt 2 Schlücke."],
      ["Daumenmeister", "Leg bis zum Spielende irgendwann unauffällig den Daumen auf die Tischkante. Wer es als Letzter nachmacht, trinkt 2 Schlücke."],
      ["Volkes Stimme", "Auf drei zeigen alle gleichzeitig auf eine Person. Wer die meisten Finger abbekommt, trinkt 2 Schlücke."],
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
      ["Aufsetzer", "Dein nächster Wurf muss einmal auf dem Tisch aufsetzen. Trifft er, suchst du einen zweiten Becher aus, der auch weg muss."],
      ["Flamingo", "Das Gegnerteam wirft seinen nächsten Zug auf einem Bein."],
      ["Störsender", "Beim nächsten Zug des Gegnerteams darfst du ablenken, wie du willst. Ball und Becher bleiben tabu."],
      ["Hinterm Rücken", "Dein nächster Wurf geht hinter dem Rücken durch. Trifft er, trinkt das ganze Gegnerteam einen Schluck extra."],
      ["Rerack", "Dein Team darf die Becher des Gegners einmal neu zusammenschieben."],
      ["Duell", "Du und der Werfer werft je einen Ball auf die Becher des anderen. Trifft nur einer, trinkt der andere 2 Schlücke."],
      ["Ansage", "Sag vor deinem nächsten Wurf, welchen Becher du triffst. Stimmt es, stellt dein Team einen eigenen Becher zurück auf den Tisch."],
    ],
  },
  c: {
    name: "Chaos",
    symbol: "🃏",
    kurz: "Regeln, die das Spiel umwerfen",
    karten: [
      ["Neue Regel", "Erfinde eine Regel, die bis zum Spielende gilt. Wer sie bricht, trinkt einen Schluck."],
      ["Stehaufbecher", "Trink den Becher aus, füll ihn nach und stell ihn zurück. Er ist wieder im Spiel."],
      ["Seitenwechsel", "Beide Teams tauschen die Tischseite und spielen mit den Bechern des anderen weiter."],
      ["Verbotenes Wort", "Bestimme ein Wort, das bis zum Spielende verboten ist. Wer es sagt, trinkt einen Schluck."],
      ["Flüsterrunde", "Bis zum nächsten Treffer wird nur geflüstert. Wer laut wird, trinkt einen Schluck."],
      ["Akzent", "Such einen Akzent aus. Bis zum nächsten Treffer sprechen alle Spieler so. Wer rausfällt, trinkt einen Schluck."],
      ["Becherklau", "Schere, Stein, Papier gegen den Werfer. Gewinnst du, trinkt das Gegnerteam einen seiner eigenen Becher und stellt ihn weg. Verlierst du, trinkst du 2 Schlücke extra."],
      ["Rollentausch", "Diesen Becher trinkt der Werfer, nicht du."],
      ["Kompliment", "Bis zum Spielende macht jeder vor seinem Wurf dem Gegner ein Kompliment. Wer es vergisst, trinkt einen Schluck."],
      ["Zeitlupe", "Bis zum nächsten Treffer bewegen sich alle Spieler in Zeitlupe. Wer normal schnell ist, trinkt einen Schluck."],
    ],
  },
  k: {
    name: "Königsbecher",
    symbol: "👑",
    kurz: "Sonderrechte für alle, die ihn trinken",
    karten: [
      ["Majestät", "Bis zum Spielende sprechen dich alle mit „Majestät“ an. Wer es vergisst, trinkt einen Schluck."],
      ["Dekret", "Bestimme eine Person, die sofort 3 Schlücke trinkt."],
      ["Hofnarr", "Ernenne einen Hofnarren. Er oder sie holt dir bis zum Spielende die Bälle zurück."],
      ["Mundschenk", "Ernenne jemanden, der bis zum Spielende deine Becher auffüllt."],
      ["Begnadigung", "Du darfst einmal einen Becher oder eine Karte ablehnen, für dich oder für jemand anderen. Mach einen Screenshot als Beweis."],
      ["Königsschuss", "Du wirfst sofort einen Extraball. Trifft er, suchst du einen zweiten Becher aus, der auch weg muss."],
      ["Steuern", "Alle Spieler zahlen dir Steuern: Jeder trinkt einen Schluck, nur du nicht."],
      ["Thronrede", "Halte einen Trinkspruch, der mindestens zehn Sekunden dauert. Danach trinken alle einen Schluck."],
      ["Königsduell", "Fordere jemanden zu Schere, Stein, Papier heraus. Wer zuerst zwei Runden gewinnt, siegt. Wer verliert, trinkt 3 Schlücke."],
      ["Verneigung", "Das Gegnerteam verneigt sich vor dir und wirft seinen nächsten Zug mit der schwachen Hand."],
    ],
  },
};

// Becher-Dreieck einer Tischseite aus Sicht des Gegners, hinterste Reihe zuerst.
// Daraus ergibt sich auch, wie viele Sticker pro Kategorie gedruckt werden.
const AUFBAU = ["stst", "ckc", "st", "s"];

if (typeof module !== "undefined") module.exports = { KATEGORIEN, AUFBAU };
