#!/bin/bash
# Miles de instrucciones por fotograma, con las cincuenta piezas.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror coste.cpp -o coste
gasta() {
    valgrind --tool=callgrind --callgrind-out-file=/dev/null ./coste "$1" "$2" 2>&1 |
        sed -n 's/.*Collected : //p'
}
fila() {
    d=$((($(gasta $1 101) - $(gasta $1 1)) / 10000))
    printf '%-42s%4d,%d\n' "$2" "$((d / 10))" "$((d % 10))"
}
fila sin 'sin bandera, siempre'
fila todas 'con bandera, y se mueve todo'
fila ninguna 'con bandera, y no se mueve nada'
