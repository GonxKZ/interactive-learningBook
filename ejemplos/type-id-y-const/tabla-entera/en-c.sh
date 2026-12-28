#!/bin/bash
# Una compilación por casilla, con la conversión como único contenido del programa.
tipos=("char**" "char* const*" "char const**" "char const* const*")
for de in "${tipos[@]}"; do
    for a in "${tipos[@]}"; do
        if "$1" -std=c23 -pedantic-errors -DDE="$de" -DA="$a" -c casilla.c -o /dev/null 2> /dev/null; then dice=sí; else dice=no; fi
        echo "$de -> $a: $dice"
    done
done
