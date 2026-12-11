# Davids Bierpong

Bierpong mit Kartenstickern. Jeder Becher trägt einen QR-Code. Wer getroffen wird, scannt ihn und zieht eine Karte.

Spielen: https://flexi-blip.github.io/bierpong/

## Was wo liegt

| Datei | Inhalt |
|---|---|
| `index.html` | Die Ansichten: Regeln mit Wurffeld, Karte, Turnierplan, Widmung, Spielleiter-Seite, Scanner |
| `karten.js` | Alle Kartentexte und der Becheraufbau |
| `stil.css` | Das ganze Aussehen |
| `app.js` | Oberfläche: Ballwurf, Kartenziehen, Scanner, Härtegrad, Turnierplan, Töne |
| `logik.js`, `test.js` | Rechenregeln (Kartenstapel, Härtegrad, Turnierbaum, Ballflug) und ihr Selbsttest |
| `druck.html` | Sticker für Etikettenbögen: Becher, Regeln, Spielleiter und Geschenkkarte |
| `qr/`, `qr-erzeugen.swift` | Die sieben QR-Codes und das Skript, das sie erzeugt (nur auf dem Mac) |
| `fremd/` | Die Bibliothek jsQR mit ihrer Lizenz. Sie liest QR-Codes auf Handys ohne eingebauten Leser, etwa iPhones |
| `sw.js`, `manifest.webmanifest`, `icon*` | Offline-Speicher und App-Symbol |
| `schrift/` | Die Schrift Anybody mit ihrer freien Lizenz |

## Karten ändern

Alle Karten stehen in `karten.js`. Jede Karte ist eine Zeile nach dem Muster `["Titel", "Was passiert."],`. Zeile ändern, löschen oder eine neue einfügen, speichern, hochladen. Die Sticker bleiben gültig, weil der QR-Code nur die Kategorie enthält und nicht die einzelne Karte.

Schlücke stehen als Zahl in geschweiften Klammern: Aus `{2}` wird auf der Karte „2 Schlücke“, aus `{1}` „einen Schluck“. Der Härtegrad rechnet diese Zahlen um.

Nach einer Änderung prüft `node test.js`, ob alles noch stimmt.

## Offline und Aktualisierungen

Beim ersten Aufruf speichert das Handy die ganze Seite. Danach läuft das Spiel auch ohne Empfang, und über „Zum Home-Bildschirm“ lässt es sich wie eine App ablegen. Mit Empfang holt es jede Datei frisch, Änderungen an der Seite sind also sofort zu sehen. Antwortet das Netz nicht innerhalb von anderthalb Sekunden, springt der gespeicherte Stand ein. Neue Dateien müssen in die Liste in `sw.js` eingetragen werden, sonst fehlen sie offline. `node test.js` meldet das.

## Scannen und Überspringen

Auf der Kartenseite öffnet „Nächsten Becher scannen“ die Kamera in der Seite. Gelesen wird nur die Kategorie des Bechers, geöffnet wird immer die eigene Seite. Ist ein Sticker nicht lesbar, zieht ein Tipp auf die Becherfarbe dieselbe Karte. „Überspringen“ zieht eine andere Karte derselben Kategorie und kostet 3 Schlücke, je nach Härtegrad 2 oder 6.

## Spielleiter und Härtegrad

Der Härtegrad gilt für alle Handys: entspannt (halbe Schlücke), normal oder eskalativ (doppelte Schlücke). Eingestellt wird er pro Runde auf der Spielleiter-Seite (`?p=spielleiter`, über den Knopf „Spielleiter“ auf der Startseite oder den Spielleiter-Sticker).

Wer zuerst auf „Spielleiter werden“ tippt, ist Spielleiter der Runde und stellt für alle um. Die anderen sehen die Stufe, können sie aber nicht ändern. Mit „Spielleiter übernehmen“ wechselt die Rolle, mit „Runde beenden“ gilt wieder normal und der Platz ist frei. Zwölf Stunden nach der letzten Änderung endet die Runde von selbst.

Das ist mit Absicht keine Sicherung, sondern eine Spielregel: Es gibt keinen Schlüssel und kein Passwort, jeder am Tisch könnte übernehmen.

Der Stand der Runde liegt beim kostenlosen Nachrichtendienst ntfy.sh unter der Adresse `RUNDE` in `app.js`. Dort stehen nur die Stufe und eine zufällige Kennung des Spielleiter-Handys. Jede Karte liest den Stand beim Öffnen. Ist der Dienst nicht erreichbar, gilt der zuletzt bekannte Stand, und gibt es ihn einmal nicht mehr, bleibt alles auf normal.

## Sticker drucken

`druck.html` ist auf selbstklebende A4-Etikettenbögen ausgelegt, voreingestellt auf 70 × 38,1 mm mit 21 Etiketten pro Blatt. Andere Formate mit 70 mm Breite stehen in der Auswahl; ein neues Format ist eine Zeile in `FORMATE` in `druck.html`.

Blatt 1 enthält 20 Becher-Sticker für beide Tischseiten und die Geschenkkarte für David, Blatt 2 den Regel-Sticker für den Tisch, den Spielleiter-Sticker und Ersatz-Sticker.

1. Probedruck mit Hilfslinien auf normalem Papier machen und mit einem Etikettenbogen gegen das Licht halten.
2. Sitzt der Druck daneben, mit „Verschieben“ in Millimetern ausgleichen. Der Browser merkt sich die Einstellung.
3. Im Druckdialog Größe 100 %, Ränder „Keine“ und Kopf- und Fußzeilen aus wählen.

Becher werden nass, deshalb die Sticker mit klarem Klebeband überkleben, wenn die Etiketten nicht wasserfest sind.

## Die Adresse darf sich nicht ändern

Die Adresse der Seite steckt in jedem gedruckten QR-Code. Wird dieses Repository umbenannt, verschoben oder gelöscht, führen alle alten Sticker ins Leere. Für eine neue Adresse die Zeile `basis` in `qr-erzeugen.swift` anpassen, `swift qr-erzeugen.swift` ausführen und alle Sticker neu drucken.
