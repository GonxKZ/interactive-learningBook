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

dice() { # dice <patrón> <orden…>
    patron=$1; shift
    codigo=0
    timeout -k 1 20 "$@" >salida 2>&1 || codigo=$?
    if grep -Eq "$patron" salida; then printf ' %-9s' 'lo ve'
    elif [ "$codigo" -eq 124 ] || [ "$codigo" -eq 137 ]; then printf ' %-9s' 'no acaba'
    else printf ' %-9s' '-'; fi
}

printf '%-20s %-9s %-9s %-9s %-9s %-9s %-9s\n' error Memcheck ASan UBSan MSan TSan TySan
for error in $(grep -o '{"[a-z-]*"' errores.c | tr -d '{"'); do
    printf '%-20s' "$error"
    dice 'ERROR SUMMARY: [1-9]' valgrind --leak-check=full ./normal "$error"
    dice 'ERROR: (Address|Leak)Sanitizer' ./asan "$error"
    dice 'runtime error' ./ubsan "$error"
    dice 'WARNING: MemorySanitizer' ./msan "$error"
    dice 'WARNING: ThreadSanitizer' ./tsan "$error"
    dice 'ERROR: TypeSanitizer' ./tysan "$error"
    echo
done
