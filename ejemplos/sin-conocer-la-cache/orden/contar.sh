#!/bin/sh
# Lo que no se encuentra en cada caché, por búsqueda. Un árbol de 22
# pisos, 48 MiB. Una TLB es una caché de líneas de 4096 bytes.
set -e
faltan() { # orden, primera caché, segunda
    valgrind --tool=callgrind --cache-sim=yes --D1="$2" --LL="$3" \
        --toggle-collect='buscando*' --callgrind-out-file=cuenta.out \
        ./buscar "$1" 22 > /dev/null 2>&1
    awk '/^(summary|totals):/ {
        printf "%8.1f %8.1f", $6 / 4e5, $9 / 4e5; exit }' cuenta.out
    rm -f cuenta.out
}
echo 'colocado         L1       L2      TLB    TLB 2'
for como in pisos emde claves azar; do
    printf '%-10s' "$como"
    faltan $como 32768,8,64 1048576,8,64
    faltan $como 294912,72,4096 12582912,24,4096
    echo
done
