#!/bin/bash
# Instrucciones de la CPU en cada parte, redondeadas a cientos.
set -euo pipefail
partes='declarar quitar vidas repartir barreras'
printf '%6s' pases
printf '%11s' $partes
echo
for n in 50 100 200 400; do
    for parte in $partes; do
        valgrind --tool=callgrind --callgrind-out-file=/dev/null \
            --collect-atstart=no ./coste $parte $n 2>&1 |
            sed -n 's/.*Collected : //p' > cuenta.$parte &
    done
    wait
    printf '%6d' $n
    for parte in $partes; do
        printf '%11d' $((($(cat cuenta.$parte) + 50) / 100 * 100))
    done
    echo
done
