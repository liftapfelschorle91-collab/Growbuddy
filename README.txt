GrowBuddy 0.2 – Testversion

Alle sechs App-Dateien (index.html, app.js, manifest.json, sw.js, icon192.png, icon512.png) im Hauptordner des vorhandenen GitHub-Repositories hochladen und gleichnamige Dateien ersetzen. README.txt ist optional. Nicht die ZIP selbst hochladen. GitHub Pages bleibt auf main / root.

Anmeldung mit dem bereits in Supabase angelegten Benutzer. Die Projekt-URL und der öffentliche Publishable Key sind im app.js hinterlegt; keine privaten Schlüssel erforderlich. Die Datenbanktabelle growbuddy_data sowie der private Bucket growbuddy-photos müssen wie eingerichtet vorhanden sein. Keine tatsächlichen Zugangsdaten in GitHub speichern.

Test: anmelden, Pflanze anlegen, Notiz erfassen, Cloud-Status prüfen; in einem anderen Browser anmelden und dieselbe Notiz sehen. Foto testen und JSON-Backup herunterladen. Danach abmelden. Kein echter Cloud-Test wurde hier durchgeführt. Nur JS-Syntax geprüft. Die alte 0.1-Datenbank wird nicht übernommen, weil noch keine Nutzerdaten vorhanden sind. Bei gleichzeitigen Änderungen auf mehreren Geräten wird ein Konflikt gemeldet, keine automatische Zusammenführung. Gelöschte Fotos werden nicht automatisch aus dem Cloud-Bucket entfernt. Fotos werden mit voreingestelltem Upload-Datum gespeichert; Aufnahmedatum kann manuell angepasst werden. Offline sind bereits lokal gespeicherte Fotos verfügbar, nicht zwingend alle Cloud-Fotos. Klima-Referenzwerte sind eigene Eingaben. PDF, Zeitraffer, Erinnerungen, individuelle Schnellbuttons, automatische EXIF-Auswertung und detaillierte Archivfunktionen sind noch nicht umgesetzt.

Version 0.3: deutsches Anzeigeformat, kompakte Pflanzenkarten, gewähltes Kalenderdatum für Einträge. Datenbankformat unverändert. Cloud und Gerätetest erforderlich. Eigene Referenzwerte ohne automatische Unterphasen.

Version 0.3.1: Kompakte Tagesansicht, Fotovorschau, Schnellaktionen vor Einträgen, Navigation und deutsche Zeitzone für neue Einträge.
