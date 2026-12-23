#!/bin/sh
# Lo que se lee de la memoria y lo que se devuelve, con las cachés L1 y
# L2 de un Zen 4 simuladas por callgrind.
set -e
echo 'versión   instrucciones  leído    devuelto'
for v in pasadas franjas; do
    valgrind --tool=callgrind --cache-sim=yes --simulate-wb=yes \
        --D1=32768,8,64 --LL=1048576,8,64 --toggle-collect='por_*' \
        --callgrind-out-file=cuenta.out ./filtro $v > /dev/null 2>&1
    awk -v v=$v '/^(summary|totals):/ {
        printf "%-9s %7.1f M %8.1f MiB %6.1f MiB\n", v, $2 / 1e6,
               ($9 + $10) / 16384, ($12 + $13) / 16384
        exit }' cuenta.out
    rm -f cuenta.out
done
