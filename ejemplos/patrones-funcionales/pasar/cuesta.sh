#!/bin/bash
# Instrucciones por marca, restando dos ejecuciones para quitar el arranque.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror cuenta.cpp criterios.cpp \
    -o cuenta
gasta() { # manera, vueltas
    valgrind --tool=callgrind --callgrind-out-file=/dev/null \
        ./cuenta "$1" 10800 "$2" 2>&1 | sed -n 's/.*Collected : //p'
}
printf '%-32s%8s%16s\n' '' 'cuántas' 'instrucciones'
for que in 'un objeto con función virtual' 'la lambda, en std::function' \
    'el tipo de la lambda, plantilla'; do
    letra=${que:0:1}
    a=$(gasta "$letra" 1) b=$(gasta "$letra" 101)
    printf '%-32s%8d%16s\n' "$que" "$(./cuenta "$letra" 10800 1)" \
        "$(awk -v a="$a" -v b="$b" 'BEGIN { printf "%.1f", (b - a) / 1e5 }' | tr . ,)"
done
