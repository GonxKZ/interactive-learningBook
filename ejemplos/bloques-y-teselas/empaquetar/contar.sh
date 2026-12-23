#!/bin/sh
# Lo que pide cada versión por cada mil multiplicaciones. Usa callgrind
# con las cachés de datos de un Zen 4 y luego con sus dos TLB, que son
# cachés con líneas de 4096 bytes.
set -e
cuenta() { # primer nivel, segundo nivel, versión, campos que suma
    valgrind --tool=callgrind --cache-sim=yes --D1="$1" --LL="$2" \
        --toggle-collect='por_*' --callgrind-out-file=cuenta.out \
        ./gemm "$3" > /dev/null 2>&1
    awk '/^(summary|totals):/ {
        m = 768 * 768 * 768 / 1000
        printf "%.0f %.1f %.1f", ($3 + $4) / m, ($6 + $7) / m,
               ($9 + $10) / m
        exit }' cuenta.out
    rm -f cuenta.out
}
echo 'versión      accesos  faltan en L1  en L2  en la TLB  en la segunda'
for v in filas teselas empaquetada; do
    set -- $(cuenta 32768,8,64 1048576,8,64 $v) \
           $(cuenta 294912,72,4096 12582912,24,4096 $v)
    printf '%-12s %7s %13s %6s %10s %14s\n' $v $1 $2 $3 $5 $6
done
