#!/bin/sh
# Millones de fallos al transponer, con las cachés de datos de un Zen 4
# y luego con sus dos TLB, contados por callgrind.
set -e
cuenta() { # primer nivel, segundo nivel, fila, tesela
    valgrind --tool=callgrind --cache-sim=yes --D1="$1" --LL="$2" \
        --toggle-collect=transpon --callgrind-out-file=cuenta.out \
        ./transponer "$3" "$4" > /dev/null 2>&1
    awk '/^(summary|totals):/ {
        printf "%.1f %.1f", ($6 + $7) / 1e6, ($9 + $10) / 1e6
        exit }' cuenta.out
    rm -f cuenta.out
}
echo 'fila  tesela   L1    L2   primera TLB  segunda TLB'
for c in '4096 4096' '4096 8' '4096 16' '4112 4096' '4112 16'; do
    set -- $c
    set -- $c $(cuenta 32768,8,64 1048576,8,64 $1 $2) \
              $(cuenta 294912,72,4096 12582912,24,4096 $1 $2)
    printf '%4s %6s %6s %5s %10s %12s\n' "$@"
done
