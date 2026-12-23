#!/bin/bash
# Instrucciones que ejecuta cada forma por cada color que mezcla.
set -euo pipefail
g++ -std=c++23 -O3 -Wall -Wextra -Wpedantic -Werror una.cpp filas.cpp -o una

contar() {
    valgrind -q --tool=callgrind --callgrind-out-file="$1.$2.cg" \
        ./una "$1" "$2" > "$1.$2.txt"
}
formas='virtual puntero function enum plantilla virtual-por-filas'
for f in $formas; do
    contar "$f" nada &
    contar "$f" todo &
    wait
    cmp "$f.todo.txt" virtual.todo.txt
done
echo 'forma                por color'
for f in $formas; do
    a=$(sed -n 's/^summary: //p' "$f.nada.cg")
    b=$(sed -n 's/^summary: //p' "$f.todo.cg")
    awk -v f="$f" -v n=$((b - a)) \
        'BEGIN { s = sprintf("%-20s%10.1f", f, n / 1e6); sub(/\./, ",", s); print s }'
done
