#!/bin/bash
# El índice sin los títulos que empiezan por una palabra vacía.
set -euo pipefail
for division in pasos decisiones; do
    cp -r "$division" "sin-vacias-$division"
    cp "cambios/vacias/$division"/* "sin-vacias-$division/"
    g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror \
        "sin-vacias-$division"/*.cpp -o "sin-vacias-$division/kwic" &
done
wait
sin-vacias-pasos/kwic < titulos.txt > sin-vacias.txt
sin-vacias-decisiones/kwic < titulos.txt | cmp - sin-vacias.txt
cat sin-vacias.txt
