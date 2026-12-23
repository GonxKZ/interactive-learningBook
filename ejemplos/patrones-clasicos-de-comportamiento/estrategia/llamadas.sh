#!/bin/bash
# Instrucciones que ejecuta cada forma por cada color que mezcla. La segunda
# cuenta es sin dejar que GCC mezcle varios colores a la vez.
set -euo pipefail
g() { g++ -std=c++23 -O3 -Wall -Wextra -Wpedantic -Werror una.cpp filas.cpp "$@"; }
g -o varios
g -fno-tree-vectorize -o uno

contar() {
    valgrind -q --tool=callgrind --callgrind-out-file="$1.$2.$3.cg" \
        "./$1" "$2" "$3" > "$1.$2.$3.txt"
}
por_color() {
    a=$(sed -n 's/^summary: //p' "$1.$2.nada.cg")
    b=$(sed -n 's/^summary: //p' "$1.$2.todo.cg")
    awk -v n=$((b - a)) \
        'BEGIN { s = sprintf("%.1f", n / 1e6); sub(/\./, ",", s); print s }'
}
echo 'forma               por color   de uno en uno'
for f in virtual puntero function enum plantilla virtual-por-filas; do
    for con in varios uno; do
        contar $con $f nada &
        contar $con $f todo &
    done
    wait
    cmp varios.$f.todo.txt varios.virtual.todo.txt
    cmp uno.$f.todo.txt varios.virtual.todo.txt
    printf '%-20s%9s%16s\n' $f "$(por_color varios $f)" "$(por_color uno $f)"
done
