#!/bin/sh
# Provoca cada error bajo cada detector y apunta si alguno ha dicho algo.
set -eu
# TySan reserva terabytes de sombra. Al abortar, Linux los recorrería todos para guardar el volcado.
echo 0 >/proc/self/coredump_filter
compilar() { "$1" -std=c23 -g -O0 -w -pthread $2 errores.c -o "$3"; }
compilar gcc '' normal
compilar gcc -fsanitize=address asan
compilar gcc -fsanitize=undefined ubsan
compilar gcc -fsanitize=thread tsan
compilar clang -fsanitize=memory msan
compilar clang -fsanitize=type tysan

dice() { # dice <casilla> <patrón> <orden…>
    casilla=$1 patron=$2; shift 2
    codigo=0
    timeout -k 1 20 "$@" >"salida-$casilla" 2>&1 || codigo=$?
    if grep -Eq "$patron" "salida-$casilla"; then respuesta='lo ve'
    elif [ "$codigo" -eq 124 ] || [ "$codigo" -eq 137 ]; then respuesta='no acaba'
    else respuesta='-'; fi
    printf ' %-9s' "$respuesta" >"casilla-$casilla"
}

printf '%-20s %-9s %-9s %-9s %-9s %-9s %-9s\n' error Memcheck ASan UBSan MSan TSan TySan
for error in $(grep -o '{"[a-z-]*"' errores.c | tr -d '{"'); do
    dice 1 'ERROR SUMMARY: [1-9]' valgrind --leak-check=full ./normal "$error" &
    dice 2 'ERROR: (Address|Leak)Sanitizer' ./asan "$error" &
    dice 3 'runtime error' ./ubsan "$error" &
    dice 4 'WARNING: MemorySanitizer' ./msan "$error" &
    dice 5 'WARNING: ThreadSanitizer' ./tsan "$error" &
    dice 6 'ERROR: TypeSanitizer' ./tysan "$error" &
    wait
    printf '%-20s' "$error"
    cat casilla-1 casilla-2 casilla-3 casilla-4 casilla-5 casilla-6
    echo
done
