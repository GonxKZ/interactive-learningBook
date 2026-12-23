#!/bin/bash
# Lo que cuesta mover las que tienen velocidad entre 10 000 entidades. Las
# instrucciones y las líneas de caché las cuenta valgrind, y van por cada una
# de las que se mueven.
set -euo pipefail
N=10000
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror recorre.cpp -o recorre
export LC_ALL=C.UTF-8
echo 'manera      pasa por  se mueven  instrucciones  líneas  suma'
for manera in objetos indices almacenes grupo tablas; do
    valgrind --tool=callgrind --callgrind-out-file=gasto \
        --toggle-collect='recorre(*' --cache-sim=yes --I1=32768,8,64 \
        --D1=32768,8,64 --LL=16777216,16,64 \
        ./recorre $manera $N > dice 2> /dev/null
    read -r miradas movidas suma < dice
    awk -v m=$manera -v v="$miradas" -v n="$movidas" -v s="$suma" '
        /^events:/ { for (i = 2; i <= NF; ++i) columna[$i] = i }
        /^(totals|summary):/ {
            lineas = $columna["D1mr"] + $columna["D1mw"]
            printf "%-10s%10d%11d%15.1f%8.2f  %s\n", m, v, n,
                $columna["Ir"] / n, lineas / n, s
            exit
        }' gasto
done
