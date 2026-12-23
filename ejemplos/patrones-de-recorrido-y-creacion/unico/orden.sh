#!/bin/bash
# Los mismos dos archivos, enlazados en los dos órdenes.
set -euo pipefail
export PRIMERO=100
prueba() {
    for a in registro mapa; do
        g++ -std=c++23 -Wall -Wextra -Werror "$@" -c $a.cpp -o $a.o
    done
    echo -n '  registro y mapa: '
    g++ registro.o mapa.o -o uno && ./uno
    echo -n '  mapa y registro: '
    g++ mapa.o registro.o -o otro && ./otro
}
echo 'con una variable global'
prueba
echo 'con una variable dentro de una función'
prueba -DCON_FUNCION
