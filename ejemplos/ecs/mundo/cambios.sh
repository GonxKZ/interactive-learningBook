#!/bin/bash
# Mil cambios de veneno entre 10 000 entidades: lo que se copia, y lo que
# cuesta cada uno según valgrind.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror cambios.cpp -o cambios
export LC_ALL=C.UTF-8
echo 'manera      bytes por cambio  instrucciones  líneas'
for manera in tablas almacenes; do
    valgrind --tool=callgrind --callgrind-out-file=gasto \
        --toggle-collect='mide(*' --cache-sim=yes --I1=32768,8,64 \
        --D1=32768,8,64 --LL=16777216,16,64 \
        ./cambios $manera 1000 > dice 2> /dev/null
    read -r bytes < dice
    awk -v m=$manera -v b="$bytes" '
        /^events:/ { for (i = 2; i <= NF; ++i) columna[$i] = i }
        /^(totals|summary):/ {
            lineas = $columna["D1mr"] + $columna["D1mw"]
            printf "%-10s%18.1f%15.0f%8.2f\n", m, b / 1000,
                $columna["Ir"] / 1000, lineas / 1000
            exit
        }' gasto
done
