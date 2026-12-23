#!/bin/bash
# Instrucciones por esfera, sin lo que se gasta en preparar los datos.
set -euo pipefail
g++ -std=c++23 -O3 -march=x86-64-v3 -Wall -Wextra -Wpedantic -Werror \
    esferas.cpp -o esferas
contar() {
    valgrind --tool=callgrind --callgrind-out-file=/dev/null \
        ./esferas "$1" "$2" 2>&1 | sed -n 's/.*Collected : //p'
}
for como in juntas columnas; do
    n=$(($(contar $como 100000) - $(contar $como 0)))
    awk -v c=$como -v q="$(./esferas $como 100000)" -v n=$n 'BEGIN {
        s = sprintf("%.1f", n / 1e5); sub(/\./, ",", s)
        printf "%-10s%s instrucciones por esfera, %s\n", c, s, q }'
done
