#!/bin/bash
# Instrucciones por cada sonido que se pide, de doscientos en doscientos.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror usa.cpp maneras.cpp -o usa
gasta() {
    valgrind --tool=callgrind --callgrind-out-file=/dev/null ./usa "$1" "$2" 2>&1 |
        sed -n 's/.*Collected : //p'
}
fila() {
    d=$((($(gasta $1 101) - $(gasta $1 1)) / 2000))
    printf '%-26s%5s\n' "$2" "$((d / 10)),$((d % 10))"
}
fila d 'una función corriente'
fila p 'el audio, como parámetro'
fila g 'por el localizador'
fila c 'por la cola'
