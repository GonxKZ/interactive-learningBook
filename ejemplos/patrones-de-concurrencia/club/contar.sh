#!/bin/bash
# Lo que gasta cada servidor por jugada. Se juegan diez rondas y luego 110, y
# se reparte la diferencia entre las 2000 jugadas de más.
#   contar.sh <«uno», o «uno veinte»> <servidores>
set -euo pipefail
C='g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror -Wno-unused-result'
for m in $2; do
    $C $m.cpp memoria.cpp -o $m
done
$C jugadores.cpp -o jugadores

llamadas() {  # modo, rondas, cómo
    strace -f -c -o cuenta.txt ./$1 > /dev/null 2>&1 &
    ./jugadores 20 $2 $3
    wait
    awk '$NF == "total" { print $(NF-1) == "total" ? 0 : $4 }' cuenta.txt
}
gasto() {  # modo, rondas, cómo
    ./$1 2> /dev/null &
    ./jugadores 20 $2 $3
    wait
}
cuadro() {  # cómo, modos
    for m in $2; do
        l1=$(llamadas $m 10 $1); l2=$(llamadas $m 110 $1)
        read -r _ c1 p1 _ _ <<< "$(gasto $m 10 $1)"
        read -r _ c2 p2 _ _ <<< "$(gasto $m 110 $1)"
        LC_ALL=es_ES.UTF-8 awk -v m=$m -v a=$l1 -v b=$l2 -v c=$c1 -v d=$c2 \
            -v e=$p1 -v f=$p2 'BEGIN {
            printf "%-16s%15.1f%12.1f%15.1f\n", m, (b-a)/2000, (d-c)/2000, (f-e)/2000 }'
    done
}
echo 'de uno en uno   entra al núcleo   se duerme   pide memoria'
cuadro uno "$2"
if [[ $1 == *veinte* ]]; then
    echo 'veinte a la vez'
    cuadro veinte "$2"
fi
