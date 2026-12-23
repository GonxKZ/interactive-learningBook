#!/bin/bash
# Compila las dos funciones y compara el código que sale, byte a byte.
set -euo pipefail
for compilador in gcc clang; do
    for archivo in con-goto con-bucle; do
        "$compilador" -std=c23 -O2 -Wall -Wextra -Werror -c "$archivo.c" -o "$archivo.o"
        objcopy -O binary -j .text "$archivo.o" "$archivo.bin"
    done
    cmp con-goto.bin con-bucle.bin
    echo "$compilador -O2: los mismos $(stat -c %s con-goto.bin) bytes"
done
