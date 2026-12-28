#!/bin/bash
# Instrucciones por sumar uno a una cuenta, de cuatro maneras.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror usa.cpp -o usa
gasta() {
    valgrind --tool=callgrind --callgrind-out-file=/dev/null ./usa "$1" "$2" 2>&1 |
        sed -n 's/.*Collected : //p'
}
vacio=$((($(gasta x 11000) - $(gasta x 1000)) / 1000))
fila() {
    d=$((($(gasta $1 11000) - $(gasta $1 1000)) / 1000 - vacio))
    printf '%-28s%3d,%d\n' "$2" "$((d / 10))" "$((d % 10))"
}
fila c 'de todos, con un cerrojo'
fila l 'con pthread_getspecific'
fila t 'con thread_local'
fila p 'suya, como parámetro'
