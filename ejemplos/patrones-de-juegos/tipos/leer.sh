#!/bin/bash
# Instrucciones por preguntar una velocidad, en un tipo que es nieto de otro.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror leer.cpp -o leer
gasta() {
    valgrind --tool=callgrind --callgrind-out-file=/dev/null \
        --toggle-collect="$3" ./leer "$1" "$2" 2>&1 |
        sed -n 's/.*Collected : //p'
}
fila() { printf '%-28s%4d\n' "$2" "$(($(gasta $1 1000 "$3") / 1000))"; }
fila c 'una clase por tipo' 'con_clase(*'
fila d 'copiando al cargar' 'copiada(*'
fila p 'preguntando a los padres' 'preguntada(*'
