#!/bin/bash
# Lo que ocupa cada versión y lo que ejecuta por cada valor de la curva.
# `en` se pide 64 veces por cada media, y son tres curvas y mil vueltas.
set -euo pipefail
echo '                     sizeof  medias  bytes de código  instrucciones por valor'
fila() { # rótulo, espacio de nombres, opciones
    g++ -std=c++23 -O2 -DVERSION="$2" $3 -Wall -Wextra -Wpedantic -Werror tres.cpp -o "$2"
    for q in nada todo; do
        valgrind -q --tool=callgrind --callgrind-out-file="$2.$q.cg" "./$2" $q > "$2.$q.txt"
    done
    cmp con_virtual.todo.txt "$2.todo.txt" > /dev/null || [ "$(cut -d' ' -f2 con_virtual.todo.txt)" = "$(cut -d' ' -f2 "$2.todo.txt")" ]
    nm -C -S --defined-only "$2" | grep -E ' (media|float media|[a-z_]+::[A-Za-z]+::(en|media))' > "$2.nm"
    bytes=0
    while read -r _ t _; do bytes=$((bytes + 16#$t)); done < "$2.nm"
    a=$(sed -n 's/^summary: //p' "$2.nada.cg"); b=$(sed -n 's/^summary: //p' "$2.todo.cg")
    awk -v r="$1" -v s="$(cut -d' ' -f1 "$2.todo.txt")" -v m="$(grep -c 'media' "$2.nm")" -v c=$bytes -v i=$((b - a)) \
        'BEGIN { printf "%s", r; for (k = length(r); k < 21; ++k) printf " "
                 t = sprintf("%6d%8d%17d%25.1f", s, m, c, i / 192000)
                 gsub(/\./, ",", t); print t }'
}
fila 'funciones virtuales' con_virtual -DBASE_COMUN
fila 'CRTP' recurrente ''
fila 'objeto explícito' explicito ''
