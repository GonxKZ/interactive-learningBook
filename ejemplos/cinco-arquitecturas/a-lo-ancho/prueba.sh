#!/bin/bash
# Compila las dos maneras de rebotar con el compilador que se le diga. Escribe si el bucle va de cuatro
# en cuatro, cuántas instrucciones cuesta mover una partícula y la huella con que acaban todas.
set -euo pipefail
export LC_ALL=C.UTF-8
if [[ $1 == g++ ]]; then avisos=-fopt-info-vec-optimized; else avisos=-Rpass=loop-vectorize; fi
echo 'rebote   compilador                    a la vez  por una   huella'
for que in con sin; do
    ancho='una'
    for f in con sin; do
        "$@" -std=c++23 $avisos -c $f-saltos.cpp -o $f.o 2> dice
        if [[ $f == "$que" ]] && grep -qE 'loop vectorized|vectorized loop' dice; then ancho='cuatro'; fi
    done
    "$@" -std=c++23 usa.cpp con.o sin.o -o usa
    todas=$(valgrind --tool=callgrind --callgrind-out-file=/dev/null --toggle-collect="${que}_saltos*" \
        ./usa $que 20 2>&1 | sed -n 's/.*Collected : //p')
    d=$((todas * 10 / 81920))
    printf '%s if   %-30s%-8s%4d,%d   %s\n' $que "$*" "$ancho" $((d / 10)) $((d % 10)) "$(./usa $que 200)"
done
