#!/bin/bash
# Hace cada cambio en las dos divisiones, comprueba que el índice sale igual
# y cuenta los archivos y las líneas que ha habido que escribir.
set -euo pipefail
cambios='entrada letras giros orden'

mkdir obra bien
cp -r pasos obra/base-pasos
cp -r decisiones obra/base-decisiones
for cambio in $cambios; do
    for division in pasos decisiones; do
        cp -r "$division" "obra/$cambio-$division"
        cp "cambios/$cambio/$division"/* "obra/$cambio-$division/"
    done
done
printf '%s\n' obra/* | xargs -P 4 -I{} bash -c \
    'g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror {}/*.cpp -o {}/kwic'

contar() {  # cambio, división
    local titulos=titulos.txt lineas=0 archivos=0 nuevas
    if [ "$1" = entrada ]; then titulos=titulos-seguidos.txt; fi
    "obra/$1-$2/kwic" < "$titulos" | cmp - indice.txt
    for archivo in "cambios/$1/$2"/*; do
        nuevas=$(diff -b "$2/${archivo##*/}" "$archivo" | grep -c '^>')
        lineas=$((lineas + nuevas)) archivos=$((archivos + 1))
    done
    printf '%6d%9d' "$archivos" "$lineas"
}

obra/base-pasos/kwic < titulos.txt > indice.txt
obra/base-decisiones/kwic < titulos.txt | cmp - indice.txt
echo '              por pasos          por decisiones'
echo 'cambio    archivos  líneas     archivos  líneas'
for cambio in $cambios; do
    printf '%-8s%s     %s\n' "$cambio" \
        "$(contar "$cambio" pasos)" "$(contar "$cambio" decisiones)"
done
