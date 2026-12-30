#!/bin/bash
# Compila cada archivo de tres maneras con el compilador que se le diga.
prueba() {
    if "$compilador" "$@" -c "$archivo.c" -o /dev/null 2> /dev/null
    then echo compila; else echo no; fi
}

compilador=$1
printf '%-10s %-10s %-20s %s\n' "" "-std=c23" "y -pedantic-errors" "-std=c2y"
for archivo in countof si bucles rangos octal contador aplazar; do
    printf '%-10s %-10s %-20s %s\n' "$archivo" \
        "$(prueba -std=c23)" \
        "$(prueba -std=c23 -pedantic-errors)" \
        "$(prueba -std=c2y -pedantic-errors)"
done
