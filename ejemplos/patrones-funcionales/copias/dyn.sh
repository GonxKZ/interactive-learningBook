#!/bin/bash
# Ocho cuentas: el código que ocupan y las instrucciones por marca.
set -euo pipefail
rustc --edition 2024 -O -D warnings una-sola.rs -o una-sola
bytes() {
    nm -S -C --defined-only una-sola | grep -E "$1" | awk '{ print $2 }' |
        { n=0; t=0; while read -r h; do t=$((t + 16#$h)); n=$((n + 1)); done; echo "$n $t"; }
}
gasta() {
    valgrind --tool=callgrind --callgrind-out-file=/dev/null ./una-sola "$1" "$2" 2>&1 |
        sed -n 's/.*Collected : //p'
}
printf '%-10s%10s%8s%16s\n' '' 'funciones' 'bytes' 'instrucciones'
for que in copias dyn; do
    patron='una_sola::copiada'
    [ $que = dyn ] && patron='una_sola::una_sola|as una_sola::Cuenta>::mira'
    read -r n t < <(bytes "$patron")
    i=$((($(gasta $que 11) - $(gasta $que 1)) / 800))
    printf '%-10s%10d%8d%16s\n' "$que" "$n" "$t" "$((i / 100)),$((i / 10 % 10))"
done
