#!/bin/bash
# Ejecuta los siete programas, tal como los compila gcc sin más, y dice cómo termina cada uno.
for programa in de-menos no-liberar sin-valor antes-de-tiempo dos-veces olvidar lo-que-no-toca; do
    gcc -std=c23 "$programa.c" -o "$programa" 2> /dev/null
    { ./"$programa" > /dev/null; } 2> /dev/null
    printf '%-16s termina con %d\n' "$programa" $?
done
