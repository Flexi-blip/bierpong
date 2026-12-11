// Richtet den Admin-Code ein. Aufruf im Projektordner: node admin-einrichten.mjs
// Vorher den Schlüssel auf github.com erzeugen und in die Zwischenablage kopieren (Anleitung in README.md).
// Das Skript prüft, ob der Schlüssel den Härtegrad wirklich ändern darf, und schreibt dann qr/admin.svg.
import { execFileSync } from "node:child_process";

const API = "https://api.github.com/repos/Flexi-blip/bierpong-einstellung/contents/einstellung.json";
const ABSENDER = { name: "Bierpong", email: "73967827+Flexi-blip@users.noreply.github.com" };
const ende = text => { console.error(text); process.exit(1); };

const schluessel = execFileSync("pbpaste", { encoding: "utf8" }).trim();
if (!/^github_pat_\w+$/.test(schluessel)) ende("In der Zwischenablage liegt kein GitHub-Schlüssel. Er beginnt mit github_pat_.");
const kopf = { Authorization: "Bearer " + schluessel, Accept: "application/vnd.github+json" };

// Probe: die Einstellung lesen und unverändert zurückschreiben. Das klappt nur mit Schreibrecht.
const lesen = await fetch(API, { headers: kopf });
if (!lesen.ok) ende(`GitHub lehnt den Schlüssel ab (Antwort ${lesen.status}). Ist er für das Repository bierpong-einstellung erstellt?`);
const { sha, content } = await lesen.json();
const schreiben = await fetch(API, { method: "PUT", headers: kopf, body: JSON.stringify({ message: "Admin-Code geprüft", content: content.replace(/\s/g, ""), sha, author: ABSENDER, committer: ABSENDER }) });
if (!schreiben.ok) ende(`Der Schlüssel darf nicht schreiben (Antwort ${schreiben.status}). Er braucht bei „Contents“ das Recht „Read and write“.`);

console.log(execFileSync("swift", ["qr-erzeugen.swift", "admin"], { input: schluessel + "\n", encoding: "utf8" }).trim());
console.log("Der Admin-Code ist fertig. Öffne druck.html per Doppelklick: Dort steht er jetzt als Etikett. Halte ihn geheim.");
