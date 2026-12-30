#!/bin/bash
# Instrucciones por elemento y peticiones de memoria, con 10000 elementos.
set -euo pipefail
rustc --edition 2024 -O -D warnings --crate-type rlib suma.rs -o libsuma.rlib
rustc --edition 2024 -O -D warnings usa.rs --extern suma=libsuma.rlib -o usa
gasta() {
    valgrind --tool=callgrind --callgrind-out-file=/dev/null ./usa "$1" "$2" 2>&1 |
        sed -n 's/.*Collected : //p'
}
printf '%-16s%14s%12s\n' '' 'instrucciones' 'peticiones'
for que in "$@"; do
    a=$(gasta "$que" 1) b=$(gasta "$que" 11)
    printf '%-16s%14s%12d\n' "$que" \
        "$(awk -v d=$((b - a)) 'BEGIN { printf "%.1f", d / 100000 }' | tr . ,)" \
        "$(./usa "$que" 1 | cut -d' ' -f2)"
done
