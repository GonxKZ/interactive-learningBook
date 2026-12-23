#!/bin/sh
# Líneas que faltan por elemento al transponer y por suma al multiplicar,
# con cuatro cachés y dos TLB simuladas. Una TLB es una caché de líneas
# de 4096 bytes.
set -e
fallos() { # qué, cómo, primera caché, segunda, entre cuántos
    valgrind --tool=callgrind --cache-sim=yes --D1="$3" --LL="$4" \
        --toggle-collect='trabajo*' --callgrind-out-file=cuenta.out \
        ./matrices "$1" "$2" > /dev/null 2>&1
    awk -v n="$5" '/^(summary|totals):/ {
        printf "%.4f %.4f", ($6 + $7) / n, ($9 + $10) / n
        exit }' cuenta.out
    rm -f cuenta.out
}
for que in transponer producto; do
    n=1048576; [ $que = producto ] && n=16777216
    echo "$que     4 KiB  32 KiB 256 KiB   1 MiB  72 pág. 3072 pág."
    for como in seguida 8 32 128 recursiva; do
        una=$(fallos $que $como 4096,8,64 262144,8,64 $n)
        otra=$(fallos $que $como 32768,8,64 1048576,8,64 $n)
        tlb=$(fallos $que $como 294912,72,4096 12582912,24,4096 $n)
        printf '%-12s%8s%8s%8s%8s%9s%10s\n' $como ${una% *} ${otra% *} \
            ${una#* } ${otra#* } $tlb
    done
done
