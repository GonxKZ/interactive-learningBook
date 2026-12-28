#!/bin/bash
# Instrucciones por consulta: mil dorsales, y a 150 les falta algo.
set -euo pipefail
printf '%-14s%10s%12s\n' '' 'con if' 'encadenada'
for cc in g++ clang++; do
    $cc -std=c++23 -O2 llama.cpp consulta.cpp -o consulta
    printf '%-14s' "$cc"
    for que in if encadenada; do
        for v in 1 11; do
            valgrind --tool=callgrind --callgrind-out-file=/dev/null \
                ./consulta $que $v 2>&1 | sed -n 's/.*Collected : //p'
        done | paste -sd' ' | awk '{ printf "%10.1f", ($2 - $1) / 10000 }' | tr . ,
    done
    echo
done
./consulta if
