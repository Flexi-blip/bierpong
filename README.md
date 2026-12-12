# Davids Bierpong

Bierpong mit Kartenstickern. Jeder Becher trägt einen QR-Code. Wer getroffen wird, scannt ihn und zieht eine Karte.

Spielen: https://davidpong.de/

## Was wo liegt

| Datei | Inhalt |
|---|---|
| `index.html` | Die Ansichten: Regeln mit Wurffeld, Karte, Lobby, Teams, Turnierplan, Wettbüro, Widmung, Spielleiter-Seite, Scanner |
| `karten.js` | Alle Kartentexte und der Becheraufbau |
| `stil.css` | Das ganze Aussehen |
| `app.js` | Oberfläche: Ballwurf, Kartenziehen, Scanner, Lobby, Härtegrad, Teams auslosen und einteilen, Turnierplan, Wettbüro, Töne |
| `logik.js`, `test.js` | Rechenregeln (Kartenstapel, Härtegrad, Lobby-Codes, QR-Bild, Anmeldung und Teams, Turnierbaum, Wetten, Ballflug) und ihr Selbsttest |
| `druck.html` | Sticker für Etikettenbögen: Becher, Mitspielen, Spielleiter und Geschenkkarte. Die QR-Codes erzeugt die Seite selbst |
| `fremd/` | Zwei fremde Bibliotheken mit ihrer Lizenz: jsQR liest QR-Codes auf Handys ohne eingebauten Leser, etwa iPhones. qrcode-generator erzeugt die QR-Codes für Einladung und Sticker |
| `sw.js`, `manifest.webmanifest`, `icon*` | Offline-Speicher und App-Symbol |
| `schrift/` | Die Schrift Anybody mit ihrer freien Lizenz |

## Karten ändern

Alle Karten stehen in `karten.js`, unter `KATEGORIEN`. Jede Karte ist eine Zeile nach dem Muster `["Titel", "Was passiert."],`. Zeile ändern, löschen oder eine neue einfügen, speichern, hochladen (siehe „Hochladen“). Die Sticker bleiben gültig, weil der QR-Code nur Kategorie und Tischseite enthält und nicht die einzelne Karte.

Schlücke stehen als Zahl in geschweiften Klammern: Aus `{2}` wird auf der Karte „2 Schlücke“, aus `{1}` „einen Schluck“. Der Härtegrad rechnet diese Zahlen um.

Steht in einer Karte „der Werfer“ (auch „den“ oder „dem Werfer“), setzt die Seite dafür einen Namen ein, wenn sie das Werfer-Team kennt (siehe „Wer hat geworfen“). Solche Karten kommen deshalb ohne „er“ und „sein“ für den Werfer aus.

Nach einer Änderung prüft `node test.js`, ob alles noch stimmt.

## Lobby

Jede Runde spielt in ihrer eigenen Lobby. Teams, Turnierplan, Wetten und Härtegrad gelten nur dort. Beim ersten Aufruf fragt die Seite nach der Lobby: Code scannen, die sechs Zeichen eintippen oder eine neue erstellen. Das Handy merkt sich die Lobby (`bierpong-lobby`), auch nach dem Schließen, bis jemand unter „Einladen“ auf „Lobby verlassen“ tippt.

- „Einladen“ auf der Startseite zeigt QR-Code und Code der Lobby zum Weitergeben. Dahinter steht der Link `https://davidpong.de/?l=CODE`.
- Becher-Sticker und Geschenkkarte tragen keine Lobby: Sie bleiben kleben und gelten für jede Runde. Steht in einem älteren Druck noch eine Lobby im Code, zählt sie nicht (`lobbyAusCode` in `logik.js`). In die Lobby kommt man über den Code, die Einladung oder den Mitspielen-Sticker.
- Ein Link, Mitspielen- oder Spielleiter-Sticker einer anderen Lobby wechselt dorthin, das Handy fragt vorher einmal nach. Beim Wechseln und Verlassen löscht es, was zur alten Lobby gehört: Teams, Turnierplan und Wettkonten (`LOBBY_DATEN` in `app.js`).
- Karten ziehen und die Widmung gehen auch ohne Lobby.
- Wer die Lobby aufmacht, ist ihr Spielleiter (siehe „Spielleiter und Mitglieder“).
- Der Code hat sechs Zeichen ohne 0, O, 1, I und L (`LOBBY_ZEICHEN` in `logik.js`). Er ist kein Passwort: Wer ihn kennt, spielt mit und kann alles, was jeder am Tisch kann.
- Jede Lobby hat beim Nachrichtendienst zwei Kanäle (`kanal()` in `app.js`). Der Dienst hält 200 Kanäle gleichzeitig, das reicht für rund 100 Lobbys.
- Eine installierte App auf dem iPhone teilt ihren Speicher nicht mit Safari. Wer dort beitritt, scannt den Code in der App oder tippt ihn ein.

## Becher mischen

„Becher mischen“ oben auf der Startseite (nur beim Spielleiter) würfelt neu, welche Sorte an welchem Platz im Dreieck steht. Der Königsbecher bleibt in der Mitte, die Zahl der Becher pro Sorte bleibt gleich. Das Handy merkt sich den Aufbau (`bierpong-aufbau`), der Ausgangsaufbau steht in `AUFBAU` in `karten.js`. Jedes Handy mischt für sich.

## Wettbüro und Casino

Unter „Wetten“ in der Leiste (`?p=wetten`) spielen alle, die gerade nicht werfen. Die Seite hat zwei Bereiche, darunter ein Reiter pro Spiel: „Wetten“ mit Treffer, Nächster, Sieger und Runde, „Casino“ mit Roulette, Automat und 17 und 4. Zu sehen ist immer ein Spiel. Welche Reiter zuletzt offen waren, merkt sich das Handy (`bierpong-reiter`, `bierpong-unter`), `?p=wetten#casino` öffnet direkt das Casino.

**Namen.** Ein Handy reicht für mehrere Leute, bis zu acht Namen pro Handy. Sie stehen oben als Pillen, darunter, was der Name gerade verteilt und trinkt („+3 −1“). Der angetippte Name gilt in allen Reitern: Seine Knöpfe sind zu sehen, die anderen Namen stehen mit ihrer laufenden Wette oder ihrem letzten Ergebnis als Zeile darunter. Das Plus öffnet das Namensfeld und „entfernen“ für den gewählten Namen. Ein oranger Punkt am Reiter heißt: Hier läuft eine Wette des gewählten Namens. Bei „Runde“ heißt er: Die Abrechnung der letzten Runde steht da.

**Schlücke auf den Knöpfen.** Es geht ums Trinken, Punkte gibt es nicht. Auf jedem Knopf steht, wie viele Schlücke der Gewinn verteilt („verteile 3“), umgerechnet auf den Härtegrad der Runde (`schluckZahl` in `logik.js`).

**Treffer-Wette.** Wird in den nächsten Minuten ein Becher getroffen? Ein Tipp setzt die Wette, danach tippt niemand mehr etwas an:

- Als Treffer zählt jeder gescannte Becher. Die Kartenseite meldet ihn von selbst, wenn sie über einen Sticker oder den Scanner der Seite geöffnet wird. Nicht als Treffer zählen Neuladen und die Zurück-Taste.
- Wird im Zeitfenster ein Becher gescannt, gewinnt „Ein Becher wird getroffen“ sofort. Läuft die Zeit ohne Scan ab, gewinnt „Kein Becher wird getroffen“.
- Die Wette zählt erst 7 Sekunden nach dem Setzen (`WETT_VORLAUF` in `logik.js`). Sonst würde jeder auf den Treffer setzen, den er gerade gesehen hat und der gleich gescannt wird.
- Die Schlücke stehen in `WETT_ZEITEN` in `logik.js`: je kürzer die Zeit, desto mehr bringt der Treffer, je länger, desto mehr bringt „kein Becher“. Nach 3 Gewinnen in Folge zählt der nächste doppelt, nach 6 dreifach. Die Schlücke richten sich nach dem Härtegrad der Runde.
- Wetten und Konten liegen nur auf dem Handy. Gespeichert werden die Wette und die Zeiten der Scans, das Ergebnis kommt einmal ins Buch des Namens (siehe Runde und Abrechnung). Kommt ein Scan erst an, nachdem die Wette gebucht ist, bleibt die Buchung, wie sie war.

**Roulette.** Jeder gescannte Becher dreht den Kessel. Wer einen Namen eingetragen hat, setzt mit einem Tipp auf Rot, Schwarz, ein Dutzend oder die Null. Der nächste gescannte Becher entscheidet, auch hier erst 7 Sekunden nach dem Setzen.

- Die Zahl wird aus der Sekunde berechnet, in der der Dienst den Scan bekommen hat (`kesselZahl` in `logik.js`). So zeigen alle Handys dieselbe Zahl, ohne dass dafür eine Nachricht nötig ist.
- Die Schlücke stehen in `FELDER` in `logik.js`. Daneben heißt einen Schluck trinken, je nach Härtegrad der Runde.
- Der Kessel dreht vier Sekunden, erst danach steht das Ergebnis da. Entscheidet ein Scan eine Wette auf diesem Handy, wartet die Drehung, bis das Roulette im Bild ist: Wer gerade bei den Wetten, weiter unten oder auf einer anderen Seite ist, sieht sie beim Zurückkommen, auch wenn die Zahl längst feststeht. Bis dahin bleiben Zahl, Verlauf und Buchung verdeckt. Der Kessel landet auf dem Scan, der die Wette entschieden hat, spätere Scans stehen beim nächsten Öffnen da (`kesselSchritt` in `logik.js`, gemerkt unter `bierpong-kessel`).
- Ohne Wette dreht der Kessel nur für Scans, die hereinkommen, während jemand zuschaut. Ältere stehen gleich da.
- Gesetzte Felder liegen wie die Treffer-Wetten nur auf dem Handy, das Ergebnis kommt ins selbe Buch.

**Automat.** Drei Walzen mit fünf Zeichen. Ein Dreh ist geschenkt, jeder gescannte Becher seit dem Eintragen des Namens bringt einen dazu. Was drei gleiche, drei Kronen und zwei gleiche bringen, steht in `automatGewinn` in `logik.js`. Das Ergebnis ist beim Tippen gespeichert, die Walzen laufen nur noch aus.

**17 und 4.** Gegen die Bank, Einsatz 1 bis 3 Schlücke. Wer näher an 21 ist, gewinnt: Einsatz verteilen, sonst Einsatz trinken. Zwei Asse gewinnen sofort, auch gegen 21 der Bank. Sie und 21 mit zwei Karten zählen doppelt, die Bank zieht bis 17 (`HAND_ZAHLT` in `logik.js`). Hände gibt es wie Drehs: eine geschenkt, eine pro gescanntem Becher. Ohne diese Grenze könnte sich jemand am Handy beliebig viele Schlücke zum Verteilen erspielen. Die offene Hand liegt im Konto und übersteht ein Neuladen.

**Spielstand.** Jeder Becher-Sticker kennt seine Tischseite. Wird ein Hopfen-Becher gescannt, hat das Team auf der Malz-Seite getroffen, und umgekehrt. Daraus zählt jedes Handy die Treffer des laufenden Spiels: Sie stehen im Turnierplan am Spiel und im Wettbüro über „Nächster Treffer“. Dafür muss ein Turnierplan laufen, und es zählen nur Sticker mit Tischseite.

**Nächster Treffer.** Ein Tipp darauf, welches Team als Nächstes trifft. Der nächste gescannte Becher mit Tischseite entscheidet, frühestens 7 Sekunden nach dem Tipp. Richtig: einen Schluck verteilen. Falsch: einen Schluck trinken. Wer auf das Team setzt, das gerade hinten liegt, bekommt das Doppelte. Endet das Spiel vorher, verfällt der Tipp. Die Tipps liegen nur auf dem Handy, die Werte stehen als `NAECHSTER` in `logik.js`.

**Nächste Sorte.** Im selben Reiter: ein Tipp darauf, welche Sorte als Nächstes fällt. Jeder gemeldete Scan trägt die Sorte des Bechers (`k` in der Nachricht `treffer`), der nächste Becher mit Sorte entscheidet, frühestens 7 Sekunden nach dem Tipp. Ein Turnierplan ist dafür nicht nötig. Je seltener die Sorte im Dreieck, desto mehr gibt es: Schluck 1 Schluck verteilen, Trickshot 2, Duell 3, Königsbecher 5. Daneben heißt einen Schluck trinken (`SORTE` und `sorteStand` in `logik.js`). Die Tipps liegen nur auf dem Handy.

**Siegerwette.** Wer einen Namen eingetragen hat, setzt 1 bis 5 Schlücke auf ein Team in einem offenen Spiel des Turnierplans. Pro Name und Spiel zählt die erste Wette. Tippt der Spielleiter im Turnierplan den Sieger an, rechnet jedes Handy von selbst ab: Verlierer trinken ihren Einsatz, Gewinner verteilen ihn. Der Spielstand beim Setzen bestimmt die Quote (`siegQuote` in `logik.js`): Liegt das Team zwei Treffer vorn, zählt der Gewinn halb, bei zwei Treffern Rückstand doppelt, bei vier dreifach. Wer verliert, trinkt immer den ganzen Einsatz. Jeder Turnierplan trägt dafür eine zufällige Kennung, damit ein neues Turnier keine alten Wetten erbt.

**Runde und Abrechnung.** Für jeden Namen zählen zwei Zahlen, die nicht verrechnet werden: was er verteilen darf und was er trinken muss. Der Reiter „Runde“ zeigt das auf jedem Handy für alle Namen der Lobby („+3 −1“), darunter klein, woraus es entstanden ist („Treffer +3, Automat −1“), und worauf jemand gerade setzt („setzt auf Kein Becher in 5 Min.“). So kann jeder nachsehen, warum jemand trinken soll. Wann getrunken wird, macht der Tisch unter sich aus.

- Die Liste läuft die ganze Runde durch. Eine Runde endet, wenn der Spielleiter im Turnierplan einen Sieger antippt oder auf seiner Seite „Jetzt abrechnen“ tippt. Dann zeigt jedes Handy die Abrechnung in Worten („verteilt 6“, „trinkt 2“). Ohne Turnierplan läuft die Runde, bis der Spielleiter abrechnet.
- Die Abrechnung steht da, bis der nächste Becher getroffen wird. Danach fängt jeder bei 0 an. Was in der Zwischenzeit entschieden wird, zählt schon für die nächste Runde.
- Liegen zwischen zwei Rundenenden kein Becher und höchstens zwei Minuten, stehen sie als eine Abrechnung da.
- Worauf jemand setzt, schickt sein Handy mit dem Stand mit (`laeuft` in der Nachricht `stand`). Die anderen Handys zeigen es, bis ein Becher oder die Uhr die Wette entschieden hat. Siegerwetten stehen ohnehin auf dem Kanal.
- Jedes Handy schreibt ein Ergebnis einmal ins Buch des Namens (`buch` im Konto: Abschnitt, Spielart, verteilen, trinken) und meldet den Stand seiner Namen von selbst an alle (Nachricht `stand`). Niemand tippt dafür etwas an.
- Ein Handy, das aus war, bucht und meldet nach, sobald das Wettbüro wieder offen ist: in die Abrechnung, solange sie dasteht, sonst in die nächste Runde. Bis dahin sehen die anderen bei seinen Namen den alten Stand.
- „Jetzt abrechnen“ nimmt außerdem allen die offenen Wetten und Serien, die Namen bleiben.
- Korrigiert der Spielleiter einen Sieger, nimmt jedes Handy die Buchung der Siegerwette zurück und bucht neu.
- Die Rechnung steht in `abrechnungsLage`, `gebucht`, `tafelStand` und `laufendOffen` in `logik.js`.

Grenzen:

- Scannt jemand ohne Empfang, kommt der Treffer nicht an und zählt für keine Wette.
- Welches Team getroffen hat, weiß das System nur aus der Tischseite auf dem Sticker und dem Turnierplan. Stehen die Teams auf der falschen Seite, zählt der Treffer für das falsche Team. Es zählt der Moment des Scannens, nicht der des Wurfs.
- Ein Sticker, der zweimal gescannt wird, zählt zweimal. Den Sieger eines Spiels tippt weiter der Spielleiter an, weil Karten Becher zurückstellen oder wegnehmen.
- Jeder gescannte Becher, jede Siegerwette und jede Meldung für die Runde (pro Name, wenn sich an Zahlen oder laufenden Wetten etwas geändert hat) ist eine Nachricht auf dem Tisch-Kanal der Lobby und zählt zu den 5000 am Tag (siehe unten). Ein Spiel hat höchstens 19 Treffer.
- Wer wettet, wird nur am Namen erkannt. Namen, Wetten und Schlücke sind wie die Anmeldungen für jeden lesbar, der den Lobby-Code kennt.
- Die Zahlen der Abrechnung meldet jedes Handy selbst, niemand prüft sie. Wem jemand seine Schlücke gibt, sagt er am Tisch, die App hält das nicht fest.
- Die Rundenenden kommen aus den Nachrichten des Kanals, und die verfallen nach zwölf Stunden. Wer am nächsten Tag weiterwettet, kann deshalb alte Zahlen vom Vorabend in der Runde sehen, bis der Spielleiter einmal abrechnet.

## Offline und Aktualisierungen

Beim ersten Aufruf speichert das Handy die ganze Seite. Danach läuft das Spiel auch ohne Empfang, und über „Zum Home-Bildschirm“ lässt es sich wie eine App ablegen. Kommt jemand von außen auf die Seite (Sticker, Lesezeichen, Neuladen), holt das Handy mit Empfang jede Datei frisch, Änderungen sind dann sofort zu sehen. Seitenwechsel innerhalb der Seite (Leiste, Scanner) kommen ohne Warten aus dem Speicher und zeigen den frischen Stand ab dem nächsten Wechsel. Antwortet das Netz nicht innerhalb von anderthalb Sekunden, springt der gespeicherte Stand ein. Neue Dateien müssen in die Liste in `sw.js` eingetragen werden, sonst fehlen sie offline. `node test.js` meldet das.

## Scannen und Überspringen

Der Scan-Knopf in der Leiste öffnet die Kamera in der Seite, „Becher scannen“ unter jeder Karte auch. Gelesen werden nur die Kategorie des Bechers und seine Tischseite, bei Einladungen die Lobby; geöffnet wird immer die eigene Seite. Eine Karte gibt es nur über einen Sticker: Die Becher auf der Startseite zeigen den Aufbau, der Ball dort ist Spielzeug, und im Scanner lässt sich keine Sorte von Hand wählen. „Überspringen“ zieht eine andere Karte derselben Kategorie und kostet 3 Schlücke, je nach Härtegrad 2 oder 6.

## Spielleiter und Mitglieder

Jede Lobby hat einen Spielleiter: das Handy, das sie aufgemacht hat. Nur er trägt Namen ein, lost oder teilt Teams ein, startet das Turnier, tippt Sieger an, stellt den Härtegrad ein und setzt die Wetten zurück. Alle anderen sind Mitglieder: Sie scannen Becher, wetten, laden ein und sehen Teams und Turnierplan, aber ohne die Knöpfe dafür. „Becher mischen“, „Spielleiter“ und „Sticker drucken“ gibt es bei ihnen nicht.

- Spielleiter wird auch, wer den Spielleiter-Sticker scannt (`?p=spielleiter&l=CODE`, `leiterAusCode` in `logik.js`). So kommt die Rolle auf das Handy des Gastgebers, wenn die Lobby beim Drucken entstanden ist, und auf ein zweites Handy. Denselben Code zeigt die Spielleiter-Seite unter „Weiterer Spielleiter“, damit die Lobby weiterläuft, wenn das erste Handy ausfällt. Beide Handys leiten dann. Der Sticker gehört deshalb nicht auf den Tisch.
- Die Rolle steht nur auf dem Handy (`bierpong-leiter`, der Code der Lobby). Die Seite blendet den Mitgliedern die Knöpfe aus (`nur-leiter` und `nur-mitglied` in `stil.css`), der Dienst prüft nichts. Das ist mit Absicht eine Spielregel und kein Schloss: Es gibt keinen Schlüssel und kein Passwort.
- Geht das Handy des Spielleiters verloren und gibt es keinen Sticker, hilft nur eine neue Lobby.

Der Härtegrad gilt für alle Handys: entspannt (halbe Schlücke), normal oder eskalativ (doppelte Schlücke). Der Spielleiter stellt ihn auf der Spielleiter-Seite ein (`?p=spielleiter`, über den Knopf „Spielleiter“ auf der Startseite). Zwölf Stunden nach der letzten Änderung gilt wieder normal.

Auf derselben Seite rechnet „Jetzt abrechnen“ für alle ab: Jedes Handy bucht im Wettbüro, was bis dahin entschieden ist, zeigt die Abrechnung und leert offene Wetten und Serien, die Namen bleiben. Das gilt auch für das Handy des Spielleiters. Dieselbe Meldung leert kein zweites Mal (`bierpong-wetten-neu`). Teams und Turnierplan bleiben unberührt.

„Lobby erstellen“ unter „Neue Lobby“ macht nach einer Rückfrage eine neue Lobby auf und zeigt ihren Code. Das Handy leitet dann die neue. Die alte bleibt bestehen, und gedruckte Mitspielen- und Spielleiter-Sticker gehören weiter zu ihr. Becher-Sticker gelten auch in der neuen.

Der Härtegrad liegt bei einem eigenen Nachrichtendienst (ntfy auf einem eigenen Server) auf dem Runden-Kanal der Lobby (`kanal("runde")` in `app.js`). Jede Karte liest ihn beim Öffnen. Ist der Dienst nicht erreichbar, gilt der zuletzt bekannte Stand, und gibt es ihn einmal nicht mehr, bleibt alles auf normal.

## Teams und Turnierplan

Das Spiel geht mit einem Handy für alle, einem pro Team oder jeder mit seinem. Alle Handys zeigen denselben Stand, einstellen kann nur der Spielleiter.

Auf der Seite „Teams“ (`?p=teams`) trägt der Spielleiter die Namen ein. Er wählt 2er- oder 3er-Teams und lost aus, das Ergebnis steht sofort bei allen. Jedes Team bekommt dabei einen zufälligen Namen aus der Liste `TEAMNAMEN` in `karten.js`, dahinter steht, wer drin ist. Geht die Zahl nicht auf, werden die Teams so gleich wie möglich: Bei 2er-Teams und ungerader Zahl gibt es ein 3er-Team, allein spielt niemand. Wer nach der Auslosung dazukommt, steht unter „Noch ohne Team“, bis neu gelost wird.

Statt zu losen geht auch „Selbst einteilen“: Namen antippen, die zusammen spielen. Bei der gewählten Teamgröße ist ein Team voll und das nächste fängt an, „Nächstes Team“ schließt eins früher, das × holt einen Namen zurück. Die Auswahl liegt nur auf diesem Handy, bis alle verteilt sind und „Fertig“ sie wie eine Auslosung an alle schickt, wieder mit zufälligen Teamnamen.

„Turnier mit diesen Teams starten“ macht aus den Teams den K.-o.-Plan. Das ist freiwillig: Im Turnierplan (`?p=turnier`) kann der Spielleiter Teams auch von Hand eintragen. Der Plan ist ein Baum: Jede Runde ist eine Spalte, weiße Linien führen von zwei Spielen zum nächsten, das Finale steht rechts. Bis acht Teams passt er auf ein Handy, darüber lässt er sich seitlich wischen. Ein Freilos ist kein Spiel: Das Team steht gleich in der nächsten Runde, ohne Linie davor (`zufluss` in `logik.js`). Der Spielleiter tippt die Sieger an, alle anderen sehen den Plan ohne Knöpfe. Tippen zwei Spielleiter-Handys fast gleichzeitig, zeigen danach alle denselben Plan, aber einer der beiden Tipps kann fehlen und muss noch einmal getippt werden.

Anmeldungen, Auslosungen und der Turnierplan liegen wie die Runde beim Nachrichtendienst, auf dem Tisch-Kanal der Lobby (`kanal("tisch")` in `app.js`), und verfallen dort nach zwölf Stunden. Dazu gehört:

- Die Namen sind für jeden lesbar, der den Lobby-Code kennt. Ein Vor- oder Spitzname reicht.
- Namen austragen, neu auslosen, neu einteilen und den Plan löschen kann nur der Spielleiter. Das regelt die Seite, nicht der Dienst.
- Der Dienst erlaubt pro Internetanschluss 5000 Nachrichten am Tag. Hängen alle im selben WLAN, zählen sie als ein Anschluss.
- Der Dienst nimmt nur die Bierpong-Kanäle an. Zieht er um, ändert sich nur die Adresse in `kanal()` in `app.js`; die Sticker bleiben gültig.
- Ohne Netz zeigt die Seite den zuletzt bekannten Stand. Eintragen und Auslosen brauchen Netz. Ein Turnier mit von Hand eingetragenen Teams geht auch ohne, es steht dann nur auf diesem Handy.

## Wer hat geworfen

Jeder Becher-Sticker trägt eine Tischseite (`s=a` oder `s=b` im Code, „Hopfen“ oder „Malz“ auf dem Sticker). Hopfen-Becher stehen auf der einen Tischseite, Malz-Becher auf der anderen. Im Turnierplan zeigt das laufende Spiel ein H und ein M: Das obere Team spielt auf Hopfen, das untere auf Malz. Die Namen stehen in `SEITEN` in `karten.js`; der Code der Sticker ändert sich nicht, wenn sie anders heißen. Laufend ist das erste Spiel im Plan, in dem beide Teams feststehen und noch niemand gewonnen hat.

Wird ein Hopfen-Becher gescannt, wurde das Team auf Hopfen getroffen. Auf der Karte steht dann statt „der Werfer“ ein zufälliger Name aus dem anderen Team. Wer wirklich geworfen hat, weiß die Seite nicht. Der Name bleibt bis zum nächsten Scan, auch nach „Überspringen“.

Es bleibt bei „der Werfer“, wenn es keinen Turnierplan oder kein laufendes Spiel gibt, wenn das Team von Hand eingetragen wurde (ohne Mitglieder) oder wenn der Sticker keine Tischseite hat. Stehen die Teams auf der falschen Seite, steht der Name aus dem falschen Team da.

## Sticker drucken

`druck.html` ist auf selbstklebende A4-Etikettenbögen ausgelegt, voreingestellt auf 70 × 38,1 mm mit 21 Etiketten pro Blatt. Andere Formate mit 70 mm Breite stehen in der Auswahl; ein neues Format ist eine Zeile in `FORMATE` in `druck.html`.

Blatt 1 enthält 20 Becher-Sticker, je zehn für Hopfen und Malz, und die Geschenkkarte für David, Blatt 2 den Mitspielen-Sticker für den Tisch, den Spielleiter-Sticker für den Gastgeber und Ersatz-Sticker.

Nur der Mitspielen- und der Spielleiter-Sticker gehören zu einer Lobby. Die Druckseite nimmt die Lobby dieses Browsers und legt eine an, wenn es noch keine gibt. Spielleiter wird dann, wer den Spielleiter-Sticker scannt. Im Feld „Lobby-Code“ lässt sich für eine andere drucken. Becher-Sticker und Geschenkkarte ziehen Karten in jeder Lobby und bringen niemanden in eine.

1. Probedruck mit Hilfslinien auf normalem Papier machen und mit einem Etikettenbogen gegen das Licht halten.
2. Sitzt der Druck daneben, mit „Verschieben“ in Millimetern ausgleichen. Der Browser merkt sich die Einstellung.
3. Im Druckdialog Größe 100 %, Ränder „Keine“ und Kopf- und Fußzeilen aus wählen.

Becher werden nass, deshalb die Sticker mit klarem Klebeband überkleben, wenn die Etiketten nicht wasserfest sind.

## Hochladen

Die Seite liegt auf einem eigenen Server. Änderungen committen, dann `sh server/ausrollen.sh` ausführen: Das Skript lässt den Selbsttest laufen und lädt die Dateien der Seite hoch. Der Ordner `server/` mit dem Skript und den Einstellungen des Servers liegt nur lokal und nicht in diesem Repository.

## Die Adresse darf sich nicht ändern

Die Adresse `davidpong.de` steckt in jedem gedruckten QR-Code. Läuft die Domain aus oder zeigt sie nicht mehr auf den Server, führen alle Sticker ins Leere. Für eine neue Adresse `BASIS` in `druck.html` anpassen und alle Sticker neu drucken.
