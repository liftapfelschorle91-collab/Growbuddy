#!/bin/bash
# Alle Browser-Tests parallel, etwa 30 Sekunden. Aufruf: bash tests/run.sh
# Testet den Arbeitsstand und das Update von der letzten anderen Version im Git-Verlauf.
cd "$(dirname "$0")/.." || exit 1
T=$(mktemp -d); mkdir "$T/alt" "$T/neu" "$T/shots"; cp ./*.* "$T/neu/"
python3 -I tests/build.py "$T/neu" check || { echo "Prüfsummen veraltet: python3 -I tests/build.py . build"; exit 1; }
for f in "$T"/neu/*.js; do node --check "$f" || exit 1; done
v=$(grep '"version"' version.json); alt=${ALT:-}
[ -z "$alt" ] && for c in $(git log --format=%H -- version.json); do [ "$(git show "$c:version.json" | grep '"version"')" != "$v" ] && alt=$c && break; done
[ -z "$alt" ] && { echo "Keine ältere Version gefunden: git fetch --unshallow oder ALT=<commit> setzen"; exit 1; }
git archive "$alt" | tar x -C "$T/alt"; echo "Neu: $v  Update von: $(grep '"version"' "$T/alt/version.json")"
port=8130; for t in tests/*.js; do port=$((port+1)); (timeout 90 node "$t" "$T" $port > "$T/$(basename "$t").log" 2>&1) & done; wait
bad=0; for l in "$T"/*.log; do echo "$(basename "$l" .log): $(grep -c '^OK' "$l") bestanden"; grep -v '^OK' "$l" | grep -v '^FEHLER: 0$'; grep -q '^FEHLER: 0$' "$l" || bad=1; done
echo "Bilder: $T/shots"; [ $bad = 0 ] && echo "ALLES BESTANDEN" || echo "FEHLGESCHLAGEN"; exit $bad
