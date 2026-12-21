#!/usr/bin/env bash
# Cuenta las líneas de cada archivo C de la carpeta y avisa de los que pasan de un límite.
set -euo pipefail

limite=${1:-20}
for archivo in *.c; do
    lineas=$(wc -l < "$archivo")
    if (( lineas > limite )); then
        echo "$archivo: $lineas líneas (más de $limite)"
    else
        echo "$archivo: $lineas líneas"
    fi
done
