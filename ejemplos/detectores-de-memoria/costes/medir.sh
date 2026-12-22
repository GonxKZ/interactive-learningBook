#!/bin/sh
# Ejecuta el mismo programa cinco veces con cada detector y se queda con el tiempo de en medio.
set -eu
export LC_ALL=C
compilar() { "$1" -std=c23 -g -O2 $2 costes.c -o "$3"; }
compilar gcc '' normal
compilar clang '' normal-clang
compilar gcc -fsanitize=undefined ubsan
compilar gcc -fsanitize=address asan
compilar gcc -fsanitize=thread tsan
compilar clang -fsanitize=memory msan

mediana() { cut -d' ' -f"$1" tiempos | sort -n | sed -n 3p; }

medir() { # medir <nombre> <orden…>
    nombre=$1; shift
    for vez in 1 2 3 4 5; do "$@" 2>/dev/null; done >tiempos
    leer=$(mediana 1); pedir=$(mediana 2)
    : "${normal_leer:=$leer}" "${normal_pedir:=$pedir}"
    awk -v n="$nombre" -v l="$leer" -v p="$pedir" -v nl="$normal_leer" -v np="$normal_pedir" \
        'BEGIN { printf "%-10s  leer %8.1f ms (x%.1f)   pedir %8.1f ms (x%.1f)\n", n, l, l/nl, p, p/np }'
}

medir GCC ./normal
medir '  UBSan' ./ubsan
medir '  ASan' ./asan
medir '  TSan' ./tsan
medir '  Memcheck' valgrind -q ./normal
unset normal_leer normal_pedir  # las veces de MSan se cuentan sobre Clang
medir Clang ./normal-clang
medir '  MSan' ./msan
