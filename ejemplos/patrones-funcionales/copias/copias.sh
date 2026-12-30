#!/bin/bash
# Una función escrita, tres compiladas. Los tamaños, en bytes de código.
set -euo pipefail
rustc --edition 2024 -O -D warnings resumen.rs -o resumen
for f in total mejor las_dos; do
    t=$(nm -S -C --defined-only resumen | awk -v f="resumen::$f" 'index($0, f) { print $2; exit }')
    printf '%-10s%5d bytes\n' "$f" $((16#$t))
done
