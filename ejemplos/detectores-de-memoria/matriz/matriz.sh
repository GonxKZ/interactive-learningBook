#!/bin/sh
# Provoca cada error bajo cada detector y apunta si alguno ha dicho algo.
set -eu
compilar() { "$1" -std=c23 -g -O0 -w -pthread $2 errores.c -o "$3"; }
compilar gcc '' normal
compilar gcc -fsanitize=address asan
compilar gcc -fsanitize=undefined ubsan
compilar gcc -fsanitize=thread tsan
compilar clang -fsanitize=memory msan
compilar clang -fsanitize=type tysan

dice() { # dice <patrón> <orden…>
    patron=$1; shift
    if timeout 60 "$@" 2>&1 | grep -Eq "$patron"; then printf ' %-9s' 'lo ve'; else printf ' %-9s' '-'; fi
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
