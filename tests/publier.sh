#!/bin/bash
# Vérifie tout, puis publie. Rien ne part si un seul contrôle échoue.
# PLAYWRIGHT=chemin de playwright ; paquets webkit2gtk-driver et xvfb pour le moteur de Safari.
cd "$(dirname "$0")/.." || exit 1
T=$(mktemp -d); ps=()
for f in docs/*.js; do node --check "$f" || exit 1; done
node tests/version.mjs || exit 1
[ -z "$(git status --porcelain)" ] || { echo "Enregistre d'abord les changements (git commit)."; exit 1; }
node tests/robot.cjs >"$T/chromium" 2>&1 & ps+=($!)
a=0; for c in "1180 820 1 0 3" "1180 820 1 1 3" "1180 820 1 2 3" "500 700 1 0 2" "500 700 1 1 2" "1180 820 0 0 1"; do
 a=$((a+10)); python3 tests/robot_webkit.py $((8900+a)) $c >"$T/webkit$a" 2>&1 & ps+=($!); done
mal=0; for p in "${ps[@]}"; do wait "$p" || mal=1; done
cat "$T"/*
node --no-warnings tests/serveur.mjs 8787 >"$T/serveur" 2>&1 & s=$!; sleep 1
node tests/essai.cjs http://localhost:8787/planner-2027/ "" >"$T/essai" 2>&1 || mal=1
kill $s; grep -v '^ok' "$T/essai"
[ $mal = 0 ] || { echo "NON PUBLIÉ : corrige d'abord."; exit 1; }
git push origin main && echo "Publié."
