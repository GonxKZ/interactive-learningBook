#!/bin/bash
# Lo que mide el marco de la corutina del club, con cada compilador.
set -euo pipefail
C='-std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror -Wno-unused-result'
g++ $C jugadores.cpp -o jugadores
for c in g++ clang++; do
    $c $C corutinas.cpp memoria.cpp -o corutinas
    printf '%-8s ' $c
    ./corutinas 2>&1 > /dev/null &
    ./jugadores 1 1 uno
    wait
done
