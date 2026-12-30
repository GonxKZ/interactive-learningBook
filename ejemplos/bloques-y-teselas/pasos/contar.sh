#!/bin/sh
# Lo que falla cada mil sumas en la L1 y la L2 de un Zen 4, simuladas
# por callgrind.
set -e
echo 'paso   L1    L2'
for paso in 256 257 272; do
    valgrind --tool=callgrind --cache-sim=yes --D1=32768,8,64 \
        --LL=1048576,8,64 --toggle-collect=vuelta \
        --callgrind-out-file=cuenta.out ./pasos $paso > /dev/null 2>&1
    awk -v p=$paso '/^(summary|totals):/ {
        printf "%4d %5.0f %5.0f\n", p, 1000 * ($6 + $7) / $4,
               1000 * ($9 + $10) / $4
        exit }' cuenta.out
    rm -f cuenta.out
done
