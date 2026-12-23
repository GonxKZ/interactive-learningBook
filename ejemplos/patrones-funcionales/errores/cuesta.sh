#!/bin/bash
# Instrucciones por línea, restando dos ejecuciones para quitar el arranque.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror lee.cpp numero.cpp \
    codigo.cpp excepcion.cpp expected.cpp -o lee
gasta() { # manera, líneas malas de cada mil, vueltas
    valgrind --tool=callgrind --callgrind-out-file=/dev/null ./lee "$@" 2>&1 |
        sed -n 's/.*Collected : //p'
}
printf '%-24s%8s%8s%8s%8s\n' 'líneas malas de cada mil' 0 10 100 1000 | sed 's/^l/ l/'
for que in 'codigo de error' 'lanzar' 'expected'; do
    printf '%-24s' "$que" | sed 's/codigo/código/'
    for malas in 0 10 100 1000; do
        a=$(gasta "${que:0:1}" $malas 1) b=$(gasta "${que:0:1}" $malas 11)
        printf '%8d' $(((b - a) / 10000))
    done
    echo
done
