#!/bin/sh
# Lo que cuesta cada punto en cada paso: instrucciones, y líneas que no
# están en la L1, en la L2 y en la primera TLB.
set -e
cuenta() { # cómo, primera caché, segunda, qué campos
    valgrind --tool=callgrind --cache-sim=yes --D1="$2" --LL="$3" \
        --toggle-collect='trabajo*' --callgrind-out-file=cuenta.out \
        ./calor "$1" > /dev/null 2>&1
    awk -v tlb="$4" '/^(summary|totals):/ {
        n = 64 * 262143
        if (tlb) printf " %9.5f", ($6 + $7) / n
        else printf " %6.1f %9.4f %9.4f", $2 / n, ($6 + $7) / n,
                    ($9 + $10) / n
        exit }' cuenta.out
    rm -f cuenta.out
}
for como in pasos trapecios base; do ./calor $como; done | uniq -c |
    awk '{ print $1 " de 3 dan los mismos bits" }'
echo 'cómo       instr.        L1        L2       TLB'
for como in pasos trapecios base; do
    printf '%-10s' $como
    cuenta $como 32768,8,64 1048576,8,64 ''
    cuenta $como 294912,72,4096 12582912,24,4096 sí
    echo
done
