#!/bin/bash
# Compila los siete programas y dice qué opción de aviso saltó en cada uno.
for programa in olvidar de-menos sin-valor no-liberar antes-de-tiempo dos-veces lo-que-no-toca; do
    avisos=$("$@" -std=c23 "$programa.c" -o "$programa" 2>&1 | grep -o '\[-W[a-z-]*' | sort -u | tr -d '[' | tr '\n' ' ')
    printf '%-16s %s\n' "$programa" "${avisos:-(nada)}"
done
