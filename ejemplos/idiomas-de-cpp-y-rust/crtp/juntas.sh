#!/bin/bash
# Las mismas tres, con las curvas y quien las usa en un solo archivo.
set -euo pipefail
printf '%-21s%s\n' '' 'instrucciones por valor'
fila() { # rótulo, espacio de nombres, opciones
    g++ -std=c++23 -O2 -DTODO_JUNTO -DVERSION="$2" $3 -Wall -Wextra \
        -Wpedantic -Werror tres.cpp -o junta
    for q in nada todo; do
        valgrind -q --tool=callgrind --callgrind-out-file=$q.cg ./junta $q > $q.txt
    done
    a=$(sed -n 's/^summary: //p' nada.cg) b=$(sed -n 's/^summary: //p' todo.cg)
    awk -v r="$1" -v i=$((b - a)) \
        'BEGIN { printf "%-21s%23.1f\n", r, i / 192000 }' | tr . ,
}
fila 'funciones virtuales' con_virtual -DBASE_COMUN
fila 'CRTP' recurrente ''
fila 'objeto explicito' explicito '' | sed 's/explicito/explícito/'
