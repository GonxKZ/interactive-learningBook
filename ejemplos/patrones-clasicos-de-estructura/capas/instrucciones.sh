#!/bin/bash
# Instrucciones por byte guardado, según las capas y la forma de ponerlas.
# «de uno en uno» son las plantillas sin que GCC use varios bytes a la vez.
set -euo pipefail
g() { g++ -std=c++23 -O3 -Wall -Wextra -Wpedantic -Werror una.cpp guardar.cpp "$@"; }
g -o una
g -fno-tree-vectorize -o de-uno-en-uno

contar() { # programa, forma, capas, todo o nada
    valgrind -q --tool=callgrind --callgrind-out-file="$1.$2.$3.$4.cg" \
        "./$1" "$2" "$3" "$4" > "$1.$2.$3.$4.txt" 2> /dev/null
}
fila() { # nombre, programa, forma
    printf '%-14s' "$1"
    for c in 1 2 3; do
        contar "$2" "$3" $c nada &
        contar "$2" "$3" $c todo &
    done
    wait
    for c in 1 2 3; do
        cmp "$2.$3.$c.todo.txt" "una.virtual.$c.todo.txt"
        a=$(sed -n 's/^summary: //p' "$2.$3.$c.nada.cg")
        b=$(sed -n 's/^summary: //p' "$2.$3.$c.todo.cg")
        awk -v n=$((b - a)) \
            'BEGIN { s = sprintf("%7.1f", n / 1e6); sub(/\./, ",", s); printf "%s", s }'
    done
    echo
}
echo 'capas               1      2      3'
fila virtual una virtual
fila plantilla una plantilla
fila bloques una bloques
fila 'de uno en uno' de-uno-en-uno plantilla
