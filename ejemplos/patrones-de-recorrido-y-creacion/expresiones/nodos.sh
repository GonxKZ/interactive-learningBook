#!/bin/bash
# Lo que cuesta evaluar un nodo. Las instrucciones y los saltos a un sitio
# que se lee de la memoria son de una expresión de mil hojas. Las líneas de
# 64 bytes que no estaban en una caché de 32 KB, de una de medio millón.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror una.cpp -o una
corre() { # forma, todo o nada
    valgrind -q --tool=callgrind --branch-sim=yes \
        --callgrind-out-file="$1.$2.cg" ./una "$1" "$2" chica > "$1.$2.txt" &
    valgrind -q --tool=cachegrind --cache-sim=yes --I1=32768,8,64 \
        --D1=32768,8,64 --LL=8388608,16,64 \
        --cachegrind-out-file="$1.$2.grande.cg" ./una "$1" "$2" grande \
        > "$1.$2.grande.txt" 2> /dev/null
    wait
}
resta() { # forma, archivo, campo del resumen
    a=$(sed -n 's/^summary: //p' "$1.nada.$2" | cut -d' ' -f"$3")
    b=$(sed -n 's/^summary: //p' "$1.todo.$2" | cut -d' ' -f"$3")
    echo $((b - a))
}
echo '           instrucciones  saltos leídos  líneas'
for f in objetos visitante variant array ordenes; do
    corre $f nada
    corre $f todo
    cmp $f.todo.txt objetos.todo.txt
    cmp $f.todo.grande.txt objetos.todo.grande.txt
    awk -v f=$f -v i="$(resta $f cg 1)" -v s="$(resta $f cg 4)" \
        -v l="$(resta $f grande.cg 5)" -v e="$(resta $f grande.cg 8)" \
        'BEGIN { t = sprintf("%-10s%14.1f%15.1f%8.2f", f, i / 1999000,
                             s / 1999000, (l + e) / 999999)
                 gsub(/\./, ",", t); sub(/ordenes/, "órdenes", t); print t }'
done
