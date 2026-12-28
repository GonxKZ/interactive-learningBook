#!/bin/bash
# Memoria de cada servidor por jugador conectado que está pensando. Se mira
# con cien y con cuatrocientos.
set -euo pipefail
C='g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror -Wno-unused-result'
$C jugadores.cpp -o jugadores
conecta() {
    ./$1 2> /dev/null &
    ./jugadores $2 1 uno
    wait
}
echo 'por jugador   pedido con new   todo el programa'
for m in hilos reactor proactor corutinas; do
    $C $m.cpp memoria.cpp -o $m
    read -r _ _ _ new1 todo1 <<< "$(conecta $m 100)"
    read -r _ _ _ new2 todo2 <<< "$(conecta $m 400)"
    printf '%-12s%12d bytes%12d,%d KB\n' $m $(((new2 - new1) / 300)) \
        $(((todo2 - todo1) / 300)) $(((todo2 - todo1) * 10 / 300 % 10))
done
