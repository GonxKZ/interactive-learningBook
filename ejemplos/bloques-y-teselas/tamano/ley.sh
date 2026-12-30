#!/bin/sh
# La mejor tesela de tres cachés sin conjuntos, cada una cuatro veces
# mayor que la anterior. Prueba lados múltiplos de ocho.
set -e
fallos() { # bytes de la caché, lado
    valgrind --tool=callgrind --cache-sim=yes \
        --D1="$1,$(($1 / 64)),64" --LL=1048576,8,64 \
        --toggle-collect=multiplica --callgrind-out-file=cuenta.out \
        ./teselas 240 "$2" > /dev/null 2>&1
    awk '/^(summary|totals):/ { print $6 + $7; exit }' cuenta.out
    rm -f cuenta.out
}
echo 'caché    mejor lado  fallos por mil'
for kib in 2 8 32; do
    menos=
    for s in 8 16 24 32 40 48 56 64; do
        cuantos=$(fallos $((kib * 1024)) $s)
        if [ -z "$menos" ] || [ "$cuantos" -lt "$menos" ]; then
            menos=$cuantos; mejor=$s
        fi
    done
    awk -v k=$kib -v s="$mejor" -v f="$menos" 'BEGIN {
        printf "%2d KiB %12d %15.1f\n", k, s, f / (240 * 240 * 240 / 1000) }'
done
