#!/bin/bash
# Instrucciones de la CPU por árbol, sin rellenar píxeles y con la escena ya
# dibujada tres veces. Se restan 400 árboles y 100, para quitar lo que se gasta
# una vez por fotograma, y se redondea a cientos.
set -euo pipefail
. ./entorno.sh
contar() {  # cómo, lado, lados y pisos
    valgrind --tool=callgrind --callgrind-out-file=/dev/null \
        --collect-atstart=no ./arboles $1 $2 $3 cuenta 2>&1 |
        sed -n 's/.*Collected : //p'
}
cientos() { echo $((($1 + 50) / 100 * 100)); }
printf '%11s%14s%14s%9s\n' 'triángulos' 'una llamada' 'todos juntos' 'de más'
for forma in '3 1' '16 4' '32 8'; do
    for como in sueltos juntos; do
        for lado in 10 20; do
            contar $como $lado "$forma" > $como.$lado &
        done
    done
    wait
    a=$((($(cat sueltos.20) - $(cat sueltos.10)) / 300))
    b=$((($(cat juntos.20) - $(cat juntos.10)) / 300))
    set -- $forma
    printf '%10d%14d%14d%9d\n' $((2 * $1 * $2)) $(cientos $a) \
        $(cientos $b) $(cientos $((a - b)))
done
