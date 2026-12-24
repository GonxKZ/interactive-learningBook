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
    suyos="$(mediana 1) $(mediana 2) $(mediana 3)"
    : "${normal:=$suyos}"
    echo "$suyos $normal" | awk -v n="$nombre" '{
        printf "%-10s", n
        for (i = 1; i <= 3; i++) printf " %9.1f ms %7s", $i, sprintf("x%.1f", $i / $(i + 3))
        print "" }'
}

echo '                en cadena           seguidas        malloc y free'
medir GCC ./normal
medir '  UBSan' ./ubsan
medir '  ASan' ./asan
medir '  TSan' ./tsan
medir '  Memcheck' valgrind -q ./normal
unset normal  # las veces de MSan se cuentan sobre Clang
medir Clang ./normal-clang
medir '  MSan' ./msan
