#!/bin/bash
# y = (a + b) / (c - d), diez veces. Se mide con las cuentas y sin ellas y se
# restan. Las líneas son las de 64 bytes que no estaban en una caché de 32 KB.
set -euo pipefail
O='g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror calcula.cpp'
$O -DVERSION=temporales -o temporales
$O -DVERSION=plantillas -o plantillas
$O -DVERSION=a_mano -DA_MANO -o a_mano
mide() { # versión, largo, todo o nada
    valgrind -q --tool=cachegrind --cache-sim=yes --I1=32768,8,64 \
        --D1=32768,8,64 --LL=8388608,16,64 \
        --cachegrind-out-file="$1.$2.$3.cg" "./$1" "$2" "$3" > "$1.$2.$3.txt" 2> /dev/null
}
suma() { sed -n 's/^summary: //p' "$1" | awk -v c="$2" -v d="$3" '{ print $c + (d ? $d : 0) }'; }
fila() { # rótulo, versión, largo
    mide "$2" "$3" nada & mide "$2" "$3" todo; wait
    [ "$(cut -d' ' -f2 "$2.$3.todo.txt")" = "$(cut -d' ' -f2 "a_mano.$3.todo.txt")" ]
    i=$(( $(suma "$2.$3.todo.cg" 1 0) - $(suma "$2.$3.nada.cg" 1 0) ))
    l=$(( $(suma "$2.$3.todo.cg" 5 8) - $(suma "$2.$3.nada.cg" 5 8) ))
    awk -v r="$1" -v n="$3" -v p="$(cut -d' ' -f1 "$2.$3.todo.txt")" -v i=$i -v l=$l \
        'BEGIN { printf "%s", r; for (k = length(r); k < 14; ++k) printf " "
                 t = sprintf("%9d%12d%15.1f%8.2f", n, p / 10, i / n / 10, l / n / 10)
                 gsub(/\./, ",", t); print t }'
}
echo '              elementos  peticiones  instrucciones  líneas'
for n in 10 1000 100000; do
    fila 'a mano' a_mano $n
    fila 'temporales' temporales $n
    fila 'plantillas' plantillas $n
done
