# Davids Bierpong

Bierpong mit Kartenstickern. Jeder Becher trägt einen QR-Code. Wer getroffen wird, scannt ihn und zieht eine Karte.

Spielen: https://flexi-blip.github.io/bierpong/

## Was wo liegt

| Datei | Inhalt |
|---|---|
| `index.html` | Regeln, Karten, Turnierplan und Widmung |
| `karten.js` | Alle Kartentexte und der Becheraufbau |
| `druck.html` | Sticker, Tischaufsteller und Geschenkkarte zum Ausdrucken |
| `qr/` | Die sechs QR-Codes |
| `qr-erzeugen.swift` | Erzeugt die QR-Codes neu (nur auf dem Mac) |
| `logik.js`, `test.js` | Spiellogik und ihr Selbsttest |

## Karten ändern

Alle Karten stehen in `karten.js`. Jede Karte ist eine Zeile nach dem Muster `["Titel", "Was passiert."],`. Zeile ändern, löschen oder eine neue einfügen, speichern, hochladen. Die Sticker bleiben gültig, weil der QR-Code nur die Kategorie enthält und nicht die einzelne Karte.

Nach einer Änderung prüft `node test.js`, ob die Datei noch stimmt.

## Sticker drucken

`druck.html` im Browser öffnen und auf A4 in Originalgröße drucken. Seite 1 enthält 20 Becher-Sticker für beide Tischseiten, Seite 2 den Tischaufsteller und die Geschenkkarte. Becher werden nass, deshalb wasserfestes Etikettenpapier nehmen oder die Sticker mit klarem Klebeband überkleben.

## Die Adresse darf sich nicht ändern

Die Adresse der Seite steckt in jedem gedruckten QR-Code. Wird dieses Repository umbenannt, verschoben oder gelöscht, führen alle alten Sticker ins Leere. Für eine neue Adresse die Zeile `basis` in `qr-erzeugen.swift` anpassen, `swift qr-erzeugen.swift` ausführen und alle Sticker neu drucken.
