#!/bin/sh
# Ordenar 1 048 576 enteros, 4 MiB. Por elemento, instrucciones y lo que
# no se encuentra en la L1, en la L2 y en la primera TLB.
set -e
cuenta() { # cómo, primera caché, segunda, si es la TLB
    valgrind --tool=callgrind --cache-sim=yes --D1="$2" --LL="$3" \
        --toggle-collect='trabajo*' --callgrind-out-file=cuenta.out \
        ./ordenar "$1" 20 > /dev/null 2>&1
    awk -v tlb="$4" '/^(summary|totals):/ {
        n = 1048576
        if (tlb) printf " %8.3f", ($6 + $7) / n
        else printf " %7.0f %8.3f %8.3f", $2 / n, ($6 + $7) / n,
                    ($9 + $10) / n
        exit }' cuenta.out
    rm -f cuenta.out
}
echo 'cómo       instr.       L1       L2      TLB'
for como in mezcla embudo-64 embudo sort; do
    printf '%-10s' $como
    cuenta $como 32768,8,64 1048576,8,64 ''
    cuenta $como 294912,72,4096 12582912,24,4096 sí
    echo
done
