#!/bin/bash
# Instrucciones por byte guardado, según las capas y la forma de ponerlas.
set -euo pipefail
g++ -std=c++23 -O3 -Wall -Wextra -Wpedantic -Werror una.cpp guardar.cpp -o una

contar() {
    valgrind -q --tool=callgrind --callgrind-out-file="$1.$2.$3.cg" \
        ./una "$1" "$2" "$3" > "$1.$2.$3.txt" 2> /dev/null
}
formas='virtual plantilla bloques'
for f in $formas; do
    for c in 1 2 3; do
        contar "$f" $c nada &
        contar "$f" $c todo &
    done
    wait
    for c in 1 2 3; do cmp "$f.$c.todo.txt" "virtual.$c.todo.txt"; done
done
echo "capas           1      2      3"
for f in $formas; do
    printf '%-10s' "$f"
    for c in 1 2 3; do
        a=$(sed -n 's/^summary: //p' "$f.$c.nada.cg")
        b=$(sed -n 's/^summary: //p' "$f.$c.todo.cg")
        awk -v n=$((b - a)) \
            'BEGIN { s = sprintf("%7.1f", n / 1e6); sub(/\./, ",", s); printf "%s", s }'
    done
    echo
done
