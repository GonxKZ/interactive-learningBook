#!/bin/bash
# Los dos programas escriben lo mismo. Cuenta las líneas y las clases.
set -euo pipefail
for p in con_clases con_funciones; do
    g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror "$p.cpp" -o "$p" &
done
wait
./con_funciones | cmp - <(./con_clases)
./con_clases
for p in con_clases con_funciones; do
    lineas=$(grep -vcE '^\s*(//.*)?$' "$p.cpp")
    clases=$(grep -cE '^struct' "$p.cpp")
    printf '%-15s%3d líneas, %d clases\n' "$p" "$lineas" "$clases"
done
