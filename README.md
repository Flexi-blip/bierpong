# Davids Bierpong

Bierpong mit Kartenstickern. Jeder Becher trägt einen QR-Code. Wer getroffen wird, scannt ihn und zieht eine Karte.

Spielen: https://flexi-blip.github.io/bierpong/

## Was wo liegt

| Datei | Inhalt |
|---|---|
| `index.html` | Die Ansichten: Regeln mit Wurffeld, Karte, Turnierplan, Widmung, Admin-Seite, Scanner |
| `karten.js` | Alle Kartentexte und der Becheraufbau |
| `stil.css` | Das ganze Aussehen |
| `app.js` | Oberfläche: Ballwurf, Kartenziehen, Scanner, Härtegrad, Turnierplan, Töne |
| `logik.js`, `test.js` | Rechenregeln (Kartenstapel, Härtegrad, Turnierbaum, Ballflug) und ihr Selbsttest |
| `druck.html` | Sticker für Etikettenbögen: Becher, Regeln und Geschenkkarte |
| `qr/`, `qr-erzeugen.swift` | Die sechs QR-Codes und das Skript, das sie erzeugt (nur auf dem Mac) |
| `admin-einrichten.mjs` | Erzeugt den geheimen Admin-Code (siehe unten) |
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

## Härtegrad und Admin-Code

Der Härtegrad gilt für alle Handys: entspannt (halbe Schlücke), normal oder eskalativ (doppelte Schlücke). Er steht in der Datei `einstellung.json` im zweiten Repository `Flexi-blip/bierpong-einstellung`. Ein Ablauf dort (`.github/workflows/veroeffentlichen.yml`) veröffentlicht daraus nur einen der drei erlaubten Werte, und jede Karte liest ihn. Ist die Datei nicht erreichbar, gilt der zuletzt bekannte Stand.

Umgestellt wird auf der Admin-Seite. Sie öffnet sich über den Admin-Code, einen QR-Code mit einem geheimen Schlüssel. Der Schlüssel gilt nur in dem Tab, in dem der Code gescannt wurde: Wer umstellen will, braucht den Admin-Code in der Hand. Eine Änderung braucht etwa eine halbe Minute, bis alle Handys sie ziehen.

Admin-Code einrichten:

1. Auf https://github.com/settings/personal-access-tokens/new einen Schlüssel anlegen: Name beliebig, Ablauf „No expiration“, Zugriff „Only select repositories“ mit `bierpong-einstellung`, unter „Repository permissions“ bei „Contents“ das Recht „Read and write“.
2. Den Schlüssel kopieren. Er beginnt mit `github_pat_`.
3. Im Projektordner `node admin-einrichten.mjs` ausführen. Das Skript prüft den Schlüssel und schreibt `qr/admin.svg`.
4. `druck.html` aus dem Ordner per Doppelklick öffnen. Der Admin-Code steht dort als Etikett auf Blatt 2.

Der Schlüssel darf nur Dateien im Repository `bierpong-einstellung` ändern. An der Spielseite kann er nichts ändern, und was er dort sonst ablegt, wird nicht veröffentlicht. `qr/admin.svg` wird nie hochgeladen (`.gitignore`), die öffentliche Druckseite zeigt den Admin-Code deshalb nicht. Ist der Code in falsche Hände geraten: den Schlüssel auf GitHub löschen, einen neuen anlegen und die Schritte wiederholen.

## Sticker drucken

`druck.html` ist auf selbstklebende A4-Etikettenbögen ausgelegt, voreingestellt auf 70 × 38,1 mm mit 21 Etiketten pro Blatt. Andere Formate mit 70 mm Breite stehen in der Auswahl; ein neues Format ist eine Zeile in `FORMATE` in `druck.html`.

Blatt 1 enthält 20 Becher-Sticker für beide Tischseiten und die Geschenkkarte für David, Blatt 2 den Regel-Sticker für den Tisch und Ersatz-Sticker.

1. Probedruck mit Hilfslinien auf normalem Papier machen und mit einem Etikettenbogen gegen das Licht halten.
2. Sitzt der Druck daneben, mit „Verschieben“ in Millimetern ausgleichen. Der Browser merkt sich die Einstellung.
3. Im Druckdialog Größe 100 %, Ränder „Keine“ und Kopf- und Fußzeilen aus wählen.

Becher werden nass, deshalb die Sticker mit klarem Klebeband überkleben, wenn die Etiketten nicht wasserfest sind.

## Die Adresse darf sich nicht ändern

Die Adresse der Seite steckt in jedem gedruckten QR-Code. Wird dieses Repository umbenannt, verschoben oder gelöscht, führen alle alten Sticker ins Leere. Für eine neue Adresse die Zeile `basis` in `qr-erzeugen.swift` anpassen, `swift qr-erzeugen.swift` ausführen und alle Sticker neu drucken.
