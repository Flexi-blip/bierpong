# Davids Bierpong

Bierpong mit Kartenstickern. Jeder Becher trägt einen QR-Code. Wer getroffen wird, scannt ihn und zieht eine Karte.

Spielen: https://flexi-blip.github.io/bierpong/

## Was wo liegt

| Datei | Inhalt |
|---|---|
| `index.html` | Die vier Ansichten: Regeln mit Wurffeld, Karte, Turnierplan, Widmung |
| `karten.js` | Alle Kartentexte und der Becheraufbau |
| `stil.css` | Das ganze Aussehen |
| `app.js` | Oberfläche: Ballwurf, Kartenziehen, Turnierplan, Töne |
| `logik.js`, `test.js` | Rechenregeln (Kartenstapel, Turnierbaum, Ballflug) und ihr Selbsttest |
| `druck.html` | Sticker für Etikettenbögen: Becher, Regeln und Geschenkkarte |
| `qr/`, `qr-erzeugen.swift` | Die sechs QR-Codes und das Skript, das sie erzeugt (nur auf dem Mac) |
| `sw.js`, `manifest.webmanifest`, `icon*` | Offline-Speicher und App-Symbol |
| `schrift/` | Die Schrift Anybody mit ihrer freien Lizenz |

## Karten ändern

Alle Karten stehen in `karten.js`. Jede Karte ist eine Zeile nach dem Muster `["Titel", "Was passiert."],`. Zeile ändern, löschen oder eine neue einfügen, speichern, hochladen. Die Sticker bleiben gültig, weil der QR-Code nur die Kategorie enthält und nicht die einzelne Karte.

Nach einer Änderung prüft `node test.js`, ob alles noch stimmt.

## Offline und Aktualisierungen

Beim ersten Aufruf speichert das Handy die ganze Seite. Danach läuft das Spiel auch ohne Empfang, und über „Zum Home-Bildschirm“ lässt es sich wie eine App ablegen. Der Preis dafür: Änderungen an der Seite sieht ein Handy erst beim zweiten Aufruf nach der Änderung. Neue Dateien müssen in die Liste in `sw.js` eingetragen werden, sonst fehlen sie offline. `node test.js` meldet das.

## Sticker drucken

`druck.html` ist auf selbstklebende A4-Etikettenbögen ausgelegt, voreingestellt auf 70 × 38,1 mm mit 21 Etiketten pro Blatt. Andere Formate mit 70 mm Breite stehen in der Auswahl; ein neues Format ist eine Zeile in `FORMATE` in `druck.html`.

Blatt 1 enthält 20 Becher-Sticker für beide Tischseiten und die Geschenkkarte für David, Blatt 2 den Regel-Sticker für den Tisch und Ersatz-Sticker.

1. Probedruck mit Hilfslinien auf normalem Papier machen und mit einem Etikettenbogen gegen das Licht halten.
2. Sitzt der Druck daneben, mit „Verschieben“ in Millimetern ausgleichen. Der Browser merkt sich die Einstellung.
3. Im Druckdialog Größe 100 %, Ränder „Keine“ und Kopf- und Fußzeilen aus wählen.

Becher werden nass, deshalb die Sticker mit klarem Klebeband überkleben, wenn die Etiketten nicht wasserfest sind.

## Die Adresse darf sich nicht ändern

Die Adresse der Seite steckt in jedem gedruckten QR-Code. Wird dieses Repository umbenannt, verschoben oder gelöscht, führen alle alten Sticker ins Leere. Für eine neue Adresse die Zeile `basis` in `qr-erzeugen.swift` anpassen, `swift qr-erzeugen.swift` ausführen und alle Sticker neu drucken.
