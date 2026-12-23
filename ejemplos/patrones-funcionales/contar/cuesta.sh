#!/bin/bash
# Instrucciones y líneas de caché por cada mil letras, en una caché de 32 KB.
set -euo pipefail
gasta() { # opción de optimización, manera, vueltas
    valgrind --cache-sim=yes --tool=cachegrind --cachegrind-out-file=/dev/null \
        --I1=32768,8,64 --D1=32768,8,64 --LL=8388608,16,64 "./wc$1" "$2" "$3" 2>&1 |
        awk '/I +refs/ { i = $NF } /D1 +misses/ { d = $4 }
             END { gsub(/,/, "", i); gsub(/,/, "", d); print i, d }'
}
printf '%-16s%10s%10s%10s\n' '' 'con -O2' 'con -O3' 'líneas' | sed 's/lí/lí/'
for o in 2 3; do
    g++ -std=c++23 -O$o -Wall -Wextra -Wpedantic -Werror wc.cpp a-mano.cpp \
        por-partes.cpp -o wc$o
done
cmp <(./wc3 a 1) <(./wc3 t 1) && cmp <(./wc3 a 1) <(./wc3 d 1)
for que in 'a mano' 'tres vueltas' 'de una vez'; do
    fila=
    for o in 2 3; do
        read -r i1 d1 < <(gasta $o "${que:0:1}" 1)
        read -r i2 d2 < <(gasta $o "${que:0:1}" 3)
        fila+=" $(((i2 - i1) / 2000))"
    done
    printf '%-16s%10d%10d%10s\n' "$que" $fila \
        "$(awk -v d=$((d2 - d1)) 'BEGIN { printf "%.1f", d / 2000 }' | tr . ,)"
done
./wc3 a 1
