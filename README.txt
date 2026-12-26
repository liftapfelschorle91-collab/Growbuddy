GrowBuddy 4.33 – Dark Graphite / Sicherungsstände bleiben länger
Stand: 25.12.2026

INSTALLATION
Alle 23 Dateien aus der ZIP gemeinsam entpacken und in das bestehende GitHub-Repository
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

VERSION 4.16 – NUR DER HERSTELLER-STICHTAG IST NEONGRÜN
Ersetzt die Kalenderdarstellung aus 4.15: Die durchgehenden neongrünen Markierungen
über die gesamte Herstellerdauer sind entfernt. Neongrün ist im Kalender nur noch
der errechnete letzte Blütetag (Blütebeginn = Tag 1) sowie sein Legendenpunkt.
Violette Blüteanzeige, Herstellerangabe und Enddatum bleiben. Der Stichtag wird
bei jeder Anzeige aus Blütebeginn und Herstellerdauer berechnet, nicht gespeichert.
Keine automatische Umstellung auf Trocknen. Geändert: calendar.js, style.css sowie
Versionsangaben in app.js, index.html, update.js, version.json, sw.js, README.txt.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud: Stichtag bei einer und
mehreren Pflanzen, Neuberechnung, Update 4.15 auf 4.16, unveränderte Daten,
Hauptseiten, Fotovergleich, Vollsicherung, Offline-Start, 320/390/768/1280 px.
Nicht getestet: echtes Android-Gerät, echte Supabase-Cloud, GitHub Pages live.

VERSION 4.17 – HERSTELLERANGABE IM PFLANZENPROFIL VIOLETT
„Hersteller-Blüte · … Tage“ im Pflanzenprofil (Übersicht und Daten) ist violett
statt neongrün. Geändert: eine Farbangabe in style.css sowie Versionsangaben.
Getestet wie 4.16 in Chromium mit Testdaten und nachgebildeter Cloud, inklusive
Update 4.16 auf 4.17. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.18 – VIER FEHLERKORREKTUREN
1. Tageswechsel: War „heute“ ausgewählt und die App über Nacht offen, gilt danach
   der neue Tag. Ein bewusst gewählter anderer Tag bleibt ausgewählt.
2. Doppeltes Tippen auf „Speichern“ in Dialogen speichert nur einmal.
3. Strom erfassen: Zeltwechsel übernimmt den letzten Zählerstand dieses Zelts;
   ein selbst eingetippter Wert bleibt stehen.
4. Fertig hochgeladene Fotos werden sofort lokal vermerkt und nach einem
   Abbruch nicht erneut gesendet. Speicherpfade und Datenstruktur unverändert.
Geändert: app.js sowie Versionsangaben. Bereits vorhandene doppelte Einträge
oder falsche Daten werden nicht automatisch verändert.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update
von 4.15 und 4.17. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.19 – PFLANZENARCHIV UND AUFGERÄUMTE BEDIENUNG
Archivieren: zusätzliche Felder „archived“ und „archivedAt“ am Pflanzendatensatz im
vorhandenen JSON. Einträge, Phasen und Fotos bleiben unverändert; Zurückholen entfernt
die Felder wieder. Archivierte Pflanzen fehlen in Zelt, Pflanzenliste und Kalender, ihre
Fotos bleiben in der Galerie. Die Tageszählung stoppt am Archivtag.
Endgültig löschen: entfernt Pflanze und ihre Einträge nach Bestätigung. Vorher
entsteht ein lokaler Sicherungsstand (die letzten drei bleiben). Bilddateien in der
Cloud werden nicht gelöscht. Kosten des Zelts bleiben.
Bedienung: Eintragen oben im Pflanzenprofil, „Vor x Tagen“, Nachfrage bei fehlender
Pflanzenauswahl, fünf Menüpunkte am Handy, „Mehr“ gruppiert. Keine Funktion entfernt.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.15 und 4.18. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.20 – ZURÜCK-TASTE UND SPRUNG ZUM STICHTAG
Zurück-Taste (Android und Browser): eine Ebene nach oben, offene Fenster werden zuerst
geschlossen, auf der Startseite wird die App verlassen. Laufende Sicherungen und
Updates werden dadurch nicht geschlossen. Adresse der App bleibt unverändert.
Stichtag: Tippen auf „Hersteller: … Tage · bis …“ wählt den Tag im Kalender, im
Pflanzenprofil öffnet sich dafür das Tagebuch. Keine Änderung an gespeicherten Daten.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.15 und 4.19. Nicht getestet: echte Android-Zurück-Taste, echte Cloud, GitHub Pages live.

VERSION 4.21 – EINTRÄGE UND KOSTEN KORRIGIEREN
Eintrag bearbeiten: Die Pflanze ist änderbar, das Zelt des Eintrags folgt der neuen Pflanze.
Ein Phasenbeginn wird nur übertragen, wenn er dort keine vorhandene Phase ersetzt; der alte
Phaseneintrag bleibt mit „phaseSuperseded“ erhalten. Ein Titelbild wird bei Bedarf gelöst.
Ablesungen, Ausgaben, Berichte und Inventar sind bearbeitbar und löschbar.
Abschlussbericht: zusätzliche Felder „from“ und „to“ im vorhandenen JSON. Es zählen Kosten,
deren Datum im Zeitraum liegt. Von Hand eingetragene Gesamtkosten bleiben stehen.
Alte Berichte ohne Zeitraum bleiben unverändert. Zählerstand: Vorschlag nach neuestem Datum.
Eingabetaste in Dialogen löst nur noch „Speichern“ aus, keine anderen Knöpfe.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.20. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.22 – CLOUD-KONFLIKT LÖSEN
Bei einem Konflikt führt der Hinweis in der Kopfzeile (oder Cloud & Backup) zum Vergleich
beider Stände. „Cloud-Stand übernehmen“ ersetzt den lokalen Stand; die Cloud wird dabei nur
gelesen. Vorher entsteht der lokale Sicherungsstand „Vor Cloud-Übernahme“. Gelingt er nicht
oder ändern sich Daten zwischendurch, wird nichts ersetzt. Nichts geschieht automatisch.
Ursache behoben: Ging nur die Antwort der Cloud verloren, galt die eigene Speicherung als
fremd. Die App merkt sich gesendete Zeitstempel (lokal) und erkennt sie wieder.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.21. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.23 – FOTOS SPARSAMER LADEN
Fotos kommen nach dem ersten Laden aus einem Foto-Speicher auf dem Gerät (Cache Storage
„growbuddy-photos-v1“, höchstens 300 Bilder, älteste zuerst entfernt, beim Abmelden geleert).
Hochgeladene Fotos lagen zusätzlich als Text im lokalen Datensatz und in den Sicherungsständen.
Diese Kopie wandert unverändert in den Foto-Speicher, aber nur, wenn die Cloud die Datei mit
gleicher Größe auflistet. Sonst bleibt sie. Cloud-Daten und Speicherpfade unverändert.
„Cloud überprüfen“ liest Fotos weiterhin direkt aus der Cloud.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.21 und 4.22. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.24 – KALENDER LEICHTER BEDIENEN
Größere Tippflächen: Pfeile in der Kopfzeile, Tage über die volle Breite, Knöpfe höher.
Weiterhin zehn Tage, Wischen und alle Funktionen unverändert.
Zeltwechsel: Der Kalender eines Zelts zeigt alle Einträge der Pflanzen, die jetzt dort
stehen. Im früheren Zelt bleiben die dort erfassten Einträge sichtbar. Nur die Anzeige ist
geändert, das gespeicherte Zelt eines Eintrags bleibt.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.23. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.25 – SUCHE IM VERLAUF
Suchfeld im Pflanzenprofil unter „Verlauf“, neben der Eintragsart und damit kombinierbar.
Gesucht wird in Notiz, Eintragsart, Phase und angezeigtem Datum; Groß- und Kleinschreibung
egal, mehrere Wörter müssen alle vorkommen. Nur Anzeige, keine Änderung an Daten.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.24. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.26 – KAMERA
Beim Hinzufügen von Fotos gibt es „Kamera“ und „Aus Galerie“, dazu eine Vorschau. „Kamera“
öffnet die Kamera-App des Handys; das Bild geht direkt an GrowBuddy und erhält das heutige
Datum, solange das Datum nicht von Hand geändert wurde. Ob die Kamera-App zusätzlich eine
Kopie in der Handy-Galerie ablegt, hängt vom Gerät ab. Am Computer nur Dateiauswahl.
Bildgröße, Speicherpfade und Datenstruktur unverändert. Die App liest keine Handy-Ordner.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.25. Nicht getestet: echte Kamera, echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.27 – NEUES ICON
Icon vom Nutzer („Grow Tagebuch“) in Kopfzeile, Seitenleiste und als App-Icon. Reste vom
Freistellen am Rand entfernt, Motiv unverändert. Neue Datei icon-maskable512.png mit dunklem
Hintergrund für den Android-Startbildschirm. Name, Adresse und Daten der App unverändert.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.26. Nicht getestet: Iconwechsel auf echtem Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.28 – NEUES PFLANZEN-SYMBOL
Blatt vom Nutzer (leaf.png) statt des Keimling-Symbols in Pflanzenliste, Menü, Zelt,
Kalender und Profil. Nicht ausgewählte Menüpunkte und Archiv zeigen es grau.
Nur Darstellung, keine Änderung an Daten.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.27. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.29 – BLÜTEN-SYMBOL
Pflanzen, deren aktuelle Phase Blüte ist, zeigen das Bild bud.png statt des Blatts:
Pflanzenliste, Zelt, Kalender, Profil und Archiv. Alle anderen Phasen zeigen das Blatt.
Das Symbol folgt den Phasendaten und wird nicht gespeichert. Hauptmenü immer Blatt.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.28. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.30 – SYMBOLE FÜR ALLE PHASEN
Keimling (sprout.png), Veggie (leaf.png), Blüte (bud.png), Trocknen (dry.png). Ohne
eingetragene Phase das Blatt. Das Symbol folgt den Phasendaten und wird nicht gespeichert.
Hauptmenü immer Blatt.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.29. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.31 – NEUE ZELT-BILDER
Bilder des Nutzers auf den beiden Zeltkarten der Startseite: tent-large.png (großes
Zelt) und tent-small.png (kleines Zelt) statt der gezeichneten Zelte.
Nur Darstellung, keine Änderung an Daten.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.30. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.32 – EINFACHER KOSTENRECHNER
Auf Wunsch des Nutzers: eine Abrechnung je Grow mit Stromverbrauch (kWh), Zusatzkosten
(Text und Betrag) und Trockengewicht. Ergebnis: Gesamtkosten und Euro pro Gramm.
Entfallen: Zählerstände, einzelne Ausgaben, Geräterechnung, Zeitraum und Zeltfilter.
Vorhandene Ablesungen und Ausgaben bleiben unter „Frühere Einträge“ erhalten, bearbeitbar
und löschbar. Abschlussberichte erscheinen als Abrechnung, ihre Werte bleiben gleich.
Zusätzliche Felder kwh, rate, note, other an „reports“ im vorhandenen JSON. Der Strompreis
kommt aus den Einstellungen und wird je Abrechnung festgehalten.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.31. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

VERSION 4.33 – SICHERUNGSSTÄNDE BLEIBEN LÄNGER
Bisher blieben nur die letzten drei lokalen Stände, Tagesstände und kleine Löschungen
verdrängten den Stand vor dem Löschen einer Pflanze. Jetzt getrennt: die letzten fünf vor
großen Änderungen (Pflanze gelöscht, Wiederherstellung, Cloud-Übernahme) und die letzten
drei sonstigen. Bei vollem Speicher werden zuerst die kleinen aufgegeben.
Die Rückfrage beim Wiederherstellen nennt den Zeitpunkt, ab dem Einträge danach fehlen.
Vorhandene Stände bleiben. Keine Änderung an Cloud-Daten.
Getestet in Chromium mit Testdaten und nachgebildeter Cloud, inklusive Update von
4.32. Nicht getestet: echtes Android-Gerät, echte Cloud, GitHub Pages live.

P04–P10 – OFFEN
Pflanzenübersicht, Klima/Sensoren, Bewässerung, Kalender/Aufgaben, Notizen/Verlauf,
Mobile Feinanpassung und abschließender vollständiger Funktionstest.
P01 färbt diese Ansichten lediglich ein; keine Strukturänderung erfolgt.

TESTPROTOKOLL (STAND 4.15)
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
