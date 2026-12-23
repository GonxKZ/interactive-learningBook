#!/bin/bash
# Instrucciones y líneas de caché que faltan, al leer y al escribir, por cada
# pieza colocada. La caché es la de valgrind, de 32 KB, 8 vías y líneas de 64
# bytes.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror millon.cpp -o millon
contar() {
    env -i PATH="$PATH" valgrind -q --tool=cachegrind --cache-sim=yes \
        --I1=32768,8,64 --D1=32768,8,64 --LL=8388608,16,64 \
        --cachegrind-out-file="$1.$2.cg" ./millon "$1" "$2" > "$1.$2.txt" 2> /dev/null
}
resta() { # forma, campo del resumen
    a=$(sed -n 's/^summary: //p' "$1.nada.cg" | cut -d' ' -f"$2")
    b=$(sed -n 's/^summary: //p' "$1.todo.cg" | cut -d' ' -f"$2")
    echo $((b - a))
}
echo '                 instrucciones   líneas que faltan'
for f in objetos revueltos array; do
    contar $f nada &
    contar $f todo &
    wait
    awk -v f=$f -v i="$(resta $f 1)" -v d="$(resta $f 5)" -v e="$(resta $f 8)" \
        'BEGIN { n["objetos"] = "recién creados"; n["revueltos"] = "revueltos"
                 n["array"] = "en un array"
                 s = sprintf("%-15s%15.1f%20.2f", n[f], i / 1001001, (d + e) / 1001001)
                 gsub(/\./, ",", s); print s }'
done
cmp revueltos.todo.txt array.todo.txt && echo 'los dos últimos colocan igual'
