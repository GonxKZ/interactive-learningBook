#!/bin/bash
# Doscientas mil vueltas de nacer y morir, con el `new` de siempre y con uno
# hecho a la medida de esta clase.
set -euo pipefail
O='g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror'
echo '                nacen  peticiones  bytes por cada uno  instrucciones'
fila() { # rótulo, versión
    $O usa.cpp "$2.cpp" -o "$2"
    for q in nada todo; do
        valgrind -q --tool=callgrind --callgrind-out-file="$2.$q.cg" "./$2" $q > "$2.$q.txt"
    done
    read -r nacen pide quedan bytes _ < "$2.todo.txt"
    a=$(sed -n 's/^summary: //p' "$2.nada.cg"); b=$(sed -n 's/^summary: //p' "$2.todo.cg")
    awk -v r="$1" -v n="$nacen" -v p="$pide" -v b="$bytes" -v q="$quedan" -v i=$((b - a)) \
        'BEGIN { printf "%s", r; for (k = length(r); k < 13; ++k) printf " "
                 t = sprintf("%8d%12d%20.1f%15.0f", n, p, b / q, i / 200000)
                 gsub(/\./, ",", t); print t }'
}
fila 'el de siempre' corriente
fila 'a la medida' propio
