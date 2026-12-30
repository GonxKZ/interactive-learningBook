#!/bin/bash
# Qué archivos hay que volver a compilar si se toca cada cabecera.
set -euo pipefail
for f in iman bola soplete herramienta suelta; do
    g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror -MMD -c $f.cpp -o $f.o
done
for h in sonido.hpp grafico.hpp mundo.hpp herramienta.hpp; do
    printf '%-16s %s\n' "$h" "$(grep -lw "$h" *.d | sed 's/\.d$//' | paste -sd' ')"
done
