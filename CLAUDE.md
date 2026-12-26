# GrowBuddy – Projektwissen für Claude

Digitales Tagebuch als Web-App (PWA). Bestehende App, die schrittweise weiterentwickelt wird – keine Neuentwicklung.
Antworten auf Deutsch, einfach und kurz. Der Nutzer arbeitet am Android-Handy.
Dieses Repository ist öffentlich: keine Zugangsdaten, E-Mail-Adressen oder echten Nutzerdaten hineinschreiben.

## Regeln des Nutzers
- Bestehende Daten, Fotos, Cloud-Daten und Speicherpfade erhalten. Keine Datenbank zurücksetzen, keine unnötigen Datenbankänderungen.
- Keine Funktion eigenmächtig entfernen. Nur Vereinbartes umsetzen; weitere Ideen vorschlagen, nicht einbauen.
- Übersichtlichkeit vor Funktionsumfang: Jeder soll zurechtkommen, möglichst wenig scrollen.
- Startseite: nur die beiden Zeltkarten, keine weiteren Karten ohne Zustimmung.
- Keine Live-Messwerte oder Geräteverbindungen vortäuschen. Klimawerte sind Referenzwerte.
- Fehlerursachen beheben. Offen sagen, was getestet wurde und was nicht.

## Design „Dark Graphite“
Hintergrund #111315, Karten #1E2125, Rahmen #35393E, Akzent #98CB76, Text #EDEFF2. Keine Verläufe, kein Glow.
Neongrün (#9cfa19) ausschließlich für den Hersteller-Stichtag im Kalender. Hersteller-Blüte im Profil violett.
Kalenderpunkte: Wasser blau, Nährstoffe rot, Foto grün, Notiz gelb, Blüte/Phase violett. Datum deutsch: 14.12.26.

## Fachliche Regeln
- Vier Phasen: Keimling, Veggie, Blüte, Trocknen (intern Keimung, Wachstum, Blüte, Trocknung). Starttag = Tag 1.
- Stichtag = Blütebeginn + Herstellerdauer − 1, wird immer berechnet, nie gespeichert. Keine automatische Umstellung auf Trocknen.
- Ersetzte Phaseneinträge bleiben mit `phaseSuperseded` erhalten.
- Archiv: `archived` und `archivedAt` am Pflanzendatensatz; Einträge und Fotos bleiben unberührt.

## Aufbau
HTML, CSS, Vanilla JS ohne Build-Werkzeug. GitHub Pages liefert `main` aus. Supabase für Daten und Fotos, IndexedDB lokal.
- `app.js` Rendering, Aktionen (`act`), Sync, Kosten, Archiv, Zurück-Taste (`navSync`)
- `calendar.js` Phasen und Kalender · `profile.js` Pflanzenprofil · `gallery.js` Fotos · `devices.js` App-Verknüpfungen
- `safety.js` Sicherung und Wiederherstellung · `update.js` + `sw.js` Updates mit SHA-256-Prüfung
- Pflanzen-Symbole je Phase (Bilder des Nutzers): `sprout.png`, `leaf.png` (Veggie, Standard), `bud.png`, `dry.png`, Auswahl in `plantGlyph` (`app.js`). Hauptmenü unten zeigt immer das Blatt.
- Zelt-Bilder der Startseite (Bilder des Nutzers): `tent-large.png`, `tent-small.png`.
- Kosten bewusst einfach (Wunsch des Nutzers): eine Abrechnung je Grow in `reports` (`kwh`, `rate`, `note`, `other`, `grams`, `total`), `costRender` und `reportEditor` in `app.js`. Alte `meters` und `expenses` nur noch unter „Frühere Einträge“.
- Lokale Sicherungsstände: 5 vor großen Änderungen (`safeLarge`) und 3 sonstige, getrennt gezählt (`safeKeep` in `safety.js`).
- Foto-Speicher auf dem Gerät: Cache Storage `growbuddy-photos-v1` (`photoBlob`, `photoTidy` in `gallery.js`). Lokale Bildkopien nie verkleinern: Sicherung und Wiederherstellung nutzen sie.

## Ablauf für jede Version
1. Eigenen Branch von `main` anlegen (z. B. `claude/growbuddy-4.21`).
2. Version erhöhen in `app.js` (2×), `index.html` (2× und 8× `?v=`), `update.js`, `version.json` (mit Neuerungen), `README.txt`.
3. `python3 -I tests/build.py . build` aktualisiert Prüfsummen und Cache-Namen in `sw.js`. Danach keine Programmdatei mehr ändern.
4. `bash tests/run.sh` muss vollständig bestehen. Für neue Funktionen Tests ergänzen. Ansichten bei 390 px per Screenshot prüfen.
5. Branch pushen, Vorschaubild zeigen, Freigabe abwarten. **Erst nach ausdrücklicher Freigabe nach `main`** – das geht sofort live.
6. Danach Veröffentlichung über die GitHub-API (`/deployments`) prüfen. ZIP nur auf Wunsch.
Zurück zu einem alten Stand nur als neue Version mit höherer Nummer.

## Stand und Fahrplan
Live ist 4.32.
- **Danach:** Optionale Mengen beim Gießen und Düngen (Liter, Dünger, pH, EC), Ein-Tipp-Eintrag erhalten; „Gespeichert · Rückgängig“.
- **Als Nächstes:** Durchgänge vergleichen.
- **Verworfen:** Direktstart fremder Apps (Chrome lässt es ohne Freigabe des Herstellers nicht zu).
- **Bestätigt:** Kamera (4.26) legt auf dem Handy des Nutzers keine Kopie in der Galerie ab; keine eigene Kamera nötig.
- **Vom Nutzer noch zu bestätigen:** neues Icon (4.27) auf dem Startbildschirm.
