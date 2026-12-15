GrowBuddy 4.0 – Design-Testversion
Vor dem Update JSON-Backup in der bisherigen App herunterladen.
ZIP in neuen Ordner entpacken. Alle 8 Dateien direkt im bestehenden GitHub-Repository im Zweig main hochladen und Commit changes bestätigen. style.css ist neu und zwingend erforderlich. Keine alten Dateien löschen. GitHub Pages unverändert lassen. Nach erfolgreichem Deployment die URL mit ?v=40 öffnen.
Datenbankname, Datenformat und Supabase-Synchronisierung sind unverändert. Kein SQL-Update erforderlich. Die bestehenden Referenzwerte bleiben eigene Eingaben. Keine neue automatische Klima- oder Foto-EXIF-Logik. Bestehende Einschränkungen der Version 0.3.1 gelten weiterhin, insbesondere Konfliktmeldung statt automatischer Zusammenführung, keine automatische Löschung von Cloud-Fotodateien, keine garantierte Offline-Verfügbarkeit aller Cloud-Fotos.
Geprüft: JS-Syntax, isolierter Chromium-Test (390 x 844) mit Testdaten für Navigation, zwei Zelte und Pflanzen, rückwirkenden Eintrag, Kostenansicht und Backup-Dialog. Datenbank und Cloud im Test deaktiviert. Echter Login, Fotos, Synchronisierung, Backup/Restore und Service Worker auf dem Samsung noch zu testen. Keine Garantie für Fehlerfreiheit.

4.1: Klimakarten und eigene Referenzprofile, JSON-Import/Export. Keine vorgegebenen Werte. Speicherstruktur unverändert.

4.2: Persönliche Nutzervorgaben als Standardprofile; gespeicherte Profile haben Vorrang. Keine wissenschaftliche Validierung. Keimung und Mittelblüte ohne eigene Vorgabe bleiben leer. Trocknung zeigt einen Hinweis statt VPD. URL ?v=42. Kein SQL-Update.
