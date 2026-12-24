#!/bin/sh
# Compila cada programa con AddressSanitizer a varios niveles y apunta si avisa.
set -eu
printf '%-14s %-6s %-8s %-8s %-8s\n' programa '' -O0 -O1 -O2
for programa in dos-veces corto; do
    for compilador in gcc clang; do
        printf '%-14s %-6s' "$programa" "$compilador"
        for nivel in -O0 -O1 -O2; do
            "$compilador" -std=c23 -g -w "$nivel" -fsanitize=address "$programa.c" -o vigilado
            if ASAN_OPTIONS=detect_leaks=0 ./vigilado >/dev/null 2>&1
            then printf ' %-8s' calla
            else printf ' %-8s' avisa
            fi
        done
        echo
    done
done
