#!/bin/sh
# Fallos por cada mil multiplicaciones, según el lado de la tesela.
# Usa callgrind con una caché de 8 KiB: 128 líneas de 64 bytes.
set -e
fallos() { # medidas de la caché, filas, lado
    valgrind --tool=callgrind --cache-sim=yes --D1="$1" \
        --LL=1048576,8,64 --toggle-collect=multiplica \
        --callgrind-out-file=cuenta.out ./teselas "$2" "$3" \
        > /dev/null 2>&1
    awk -v n="$2" '/^(summary|totals):/ {
        printf "%.0f", 1000 * ($6 + $7) / (n * n * n); exit }' cuenta.out
    rm -f cuenta.out
}
echo 'lado  240, sin conjuntos  240, ocho vías  256, ocho vías'
for s in 4 8 12 16 18 20 24 32 48 240; do
    printf '%4s %19s %15s %15s\n' "$s" "$(fallos 8192,128,64 240 $s)" \
        "$(fallos 8192,8,64 240 $s)" "$(fallos 8192,8,64 256 $s)"
done
