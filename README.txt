GrowBuddy 4.15 – Dark Graphite / Vier Phasen und Hersteller-Blütedauer
Stand: 23.12.2026

INSTALLATION
Alle 15 Dateien aus der ZIP gemeinsam entpacken und in das bestehende GitHub-Repository
hochladen, einmal committen. Nicht das Repository, den Browser-Speicher oder die installierte
Web-App löschen. Die bestehende URL verwenden. Vorher ist eine Vollsicherung inklusive
Fotos (Cloud & Datensicherung > Vollsicherung erstellen > Teilen / Google Drive) empfohlen.
Version 4.9 ist separat als unveränderter Rückfallstand gesichert. Ein Web-Update ist kein Datenbank-Update.
Eine Rückkehr zum alten Design muss als neues Release mit höherer Versionsnummer
veröffentlicht werden, nicht durch blindes Hochladen des alten Service Workers.

PROJEKTANALYSE
Bestehender Stack: HTML, CSS, Vanilla JavaScript, Supabase, IndexedDB, Service Worker.
index.html enthält die feste App-Hülle (Header, Hauptbereich, Navigation, Dialoge).
app.js enthält Rendering, Aktionen, Login, Daten- und Kostenlogik.
calendar.js, profile.js, gallery.js, devices.js, safety.js und update.js sind vorhandene
Funktionsmodule. style.css enthält das gemeinsame Design. Die bestehende SVG-Iconbibliothek
wird unverändert verwendet. Keine neuen Abhängigkeiten, Tabellen, Speicherpfade oder APIs.
Keine Zugangsdaten ergänzt. Die bestehenden öffentlich nutzbaren Supabase-Konfigurationsdaten
bleiben unverändert. Kein Schreibzugriff auf echte Nutzerdaten für die Tests.

P01 – IMPLEMENTIERT, VISUELLE ABNAHME OFFEN
Zentrale Designvariablen für Dark Graphite: #111315, #1E2125, #35393E, #98CB76, #EDEFF2.
Ergänzende Variablen für Sekundärtext, Eingabefelder, ausgewählte Zustände, Ereignisfarben,
Typografie, Abstände und Radien. Flächige Karten statt Gradienten, keine Glow-Effekte.
Bisherige Seiten und Komponenten sind durchgehend neu eingefärbt; die vorhandenen
Bedienelemente, Routen, Kalender-Phasen und Einträge behalten ihre Bedeutung.
Wasser blau, Nährstoffe rot. Fotoabdeckung ist eine funktionale, gleichmäßige transparente
Fläche zur Textlesbarkeit, kein Verlauf. Ausgewählte Galerie-Bilder haben eine grüne Kontur.
Fokusrahmen auch für Textfelder, Links und aufklappbare Bereiche.
Bestehende Smartphone- und Tablet-Breakpoints bleiben erhalten.
Haupttext/Kartenfläche: 14,03:1, Sekundärtext/Kartenfläche: 7,73:1,
Akzent/Kartenfläche: 8,57:1, Primärbutton-Text/Akzent: 8,91:1 (berechnet).
Das sind ausgewählte Farbpaare, kein vollständiger Barrierefreiheits-Audit.
Das Referenzbild liegt seit der P02-Planung vor und ist die Grundlage für die folgenden Schritte.

P02 – IMPLEMENTIERT, VISUELLE ABNAHME OFFEN
Vorhandene sieben Menüpunkte und data-act-Ziele unverändert. Desktop und breite Tablets
ab 900 px: feste Sidebar, Marke im linken Bereich, Icon/Text-Zeilen, aktiver Menüpunkt,
Mehr & Einstellungen am unteren Ende. Kontextbezogene Kopfzeile mit unverändertem
Cloud-Status; keine simulierten Sensorverbindungen. Smartphones und schmale Tablets:
vorhandene kompakte untere Navigation mit allen sieben Zielen. Login und Ladeansicht
bleiben ohne Navigation. Keine Änderung der Daten- oder Routinglogik.
Automatisierter Test: alle Routen, aktiver Menüpunkt, Header, Zelt/Profile/Galerie-Rückweg,
Zugang zu Einstellungen/Backups/Updates, Login/Ladezustand und unveränderte Daten bestanden.
Die responsive Darstellung bei 320/390/768/900/1024/1440 px muss im Browser geprüft werden.

P03 – ÜBERARBEITET NACH NUTZERWUNSCH
Startseite bewusst vereinfacht: nur vorhandene Zelte, eigenständige Zelt-Symbole
im Anthrazit-Grün-Stil, Zeltname und echte Anzahl aktiver Pflanzen. Kleines
Zelt mit kleinerer Illustration. Beide Karten sind direkt anklickbar und öffnen
die unveränderte Zeltansicht. Keine anderen Karten, Diagramme, Notizen oder
Schnellzugriffe auf der Startseite. Die ursprüngliche P03-Version 4.12 bleibt
als eigener Release gesichert; alle Daten und Detailansichten bleiben erhalten.
Klima-Ratgeber, Inventar und Backup über Mehr; Kalender, Pflanzen, Galerie,
Geräte und Kosten über ihre bisherigen Navigationseinträge. Der Hinweis auf
Vollsicherung steht jetzt unter Mehr. Das automatische Update bleibt unverändert;
Nutzer hat bestätigt, dass es nach Wartezeit funktioniert.
Die Oberfläche wird künftig schrittweise vom reduzierten Startbildschirm aus aufgebaut.
Automatisierter Test: exakt zwei Karten bei vorhandenen zwei Zelten, echte
Pflanzenanzahl, passende Aktionen, unterschiedliche Symbolgrößen, unveränderte
Daten und Zugriff auf bestehende Funktionen.

VERSION 4.15 – VIER PHASEN UND HERSTELLER-BLÜTEDAUER
Pflanzenprofil > Phasen bearbeiten: exakt vier frei änderbare Datumsfelder,
Keimling, Veggie, Blüte und Trocknen. Datum leeren entfernt die Phase aus
dem aktiven Verlauf. Der zuletzt begonnene Abschnitt zählt (bei gleichem
Datum die spätere der vier Phasen). Liegt ein eingegebenes Datum vor dem
Pflanzenstart, wird dieser mit korrigiert. Tatsächliche Phasendaten dürfen
nicht in der Zukunft liegen. Frühere, mehrfach gespeicherte oder durch
Korrekturen ersetzte Phaseneinträge bleiben in der Datenbank erhalten,
werden aber nicht mehr als aktive Phase angezeigt. Frühere Ernte- und
Abgeschlossen-Einträge bleiben archiviert, gehören nicht zur Vier-Phasen-Ansicht.
Kalender, Pflanzenprofil und Pflanzenübersicht berechnen den Tag inkl.
Starttag (Tag 1) aus den aktiven Startdaten. Separates optionales
Herstellerfeld: Blütedauer in ganzen Tagen, 1 bis 999. Ab eingetragenem
Blütebeginn markiert der Kalender die Herstellerschätzung neongrün,
inklusive des letzten geplanten Tages. Keine automatische Phasenumstellung
oder erfundene Ernte. Tatsächlicher Trocknungsbeginn bleibt bearbeitbar.
Die Felder werden im vorhandenen JSON-Datensatz gespeichert; keine
Datenbankmigration, keine Änderung der Cloud-API, keine Fotolöschung.
Getestet: vier Felder, rückdatierte und geleerte Phasen, Tagzählung 16/27,
alte Mehrfacheinträge, getrennte Pflanzen, 60/63 Tage Herstellerplanung,
Kalender-Markierung, serialisierte Speicherung, alle vorhandenen Logiktests.
Visuelle Prüfung auf Android und Live-Cloud-Test noch ausstehend.

P04–P10 – OFFEN
Pflanzenübersicht, Klima/Sensoren, Bewässerung, Kalender/Aufgaben, Notizen/Verlauf,
Mobile Feinanpassung und abschließender vollständiger Funktionstest.
P01 färbt diese Ansichten lediglich ein; keine Strukturänderung erfolgt.

TESTPROTOKOLL
Bestanden: JavaScript-Syntax; Vergleich mit 4.12 (Funktionsmodule bytegleich außer
Versionslabel, vereinfachter Startseite und Backup-Hinweis in app.js sowie Versionskonstante in update.js); CSS-Struktur und Variablen;
automatisierte Logiktests für Dashboard, Navigation, Kalender, Geräte, Galerie, Pflanzenprofil, Backups,
Konfliktschutz, verifizierte Release-Dateien und Update-Sicherheitsbedingungen.
Nicht möglich: visueller Browser-Test inkl. Galerie-Interaktion im echten Browser,
weil Chromium in der Testumgebung nicht startet. Live-Login, Supabase, Installation
auf Android/Tablet/Desktop und Referenzabgleich noch offen. Keine vollständige Freigabe.
Anwenderprüfung: bestehende Daten / Fotos sehen, Zelte öffnen, Kalender umschalten,
Galerie und Vergleich öffnen, Profil aufrufen, Kosten und Datensicherung prüfen.

UPDATE-HINWEIS
Die vorhandene Update-Erkennung (4.9) bleibt vollständig erhalten: beim Öffnen, bei Rückkehr
in den Vordergrund, bei Online-Verbindung sowie alle fünf Minuten in der geöffneten App.
Unter Mehr > App-Updates kann manuell geprüft werden. Der Service Worker prüft SHA-256
aller Programm-Assets. Bei unvollständiger Veröffentlichung wird die neue Version verworfen.
Bei Bestätigung werden Cloud-Synchronisierung und lokale Speicherung geprüft.
Konflikte, Offline-Status, laufende Sicherungen oder lokale Speicherprobleme verhindern
den durch die App ausgelösten Neustart. Der Browser kann vollständig installierte Worker
auch aktivieren, wenn die alten Seiten geschlossen werden; Nutzerdaten bleiben bestehen.
Keine Browserdaten löschen. Nicht gleichzeitig in mehreren Tabs bearbeiten.
