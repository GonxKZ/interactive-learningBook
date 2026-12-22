#!/bin/bash
# Compila `f` con cada tipo detrás del segundo puntero y dice qué devuelve.
opciones=("-O0" "-O2" "-O2 -fno-strict-aliasing")
tipos=(int unsigned long "long long" short char "signed char" "unsigned char"
       float double puntero caja ajena real_libre)
for compilador in gcc clang; do
    for forma in "" "-DCOPIA"; do
        for tipo in "${tipos[@]}"; do
            fila="$compilador|${forma:-asignar}|$tipo"
            for opcion in "${opciones[@]}"; do
                if $compilador -std=c23 -w $opcion $forma "-DB=$tipo" pareja.c -o pareja 2> /dev/null; then
                    fila+="|$(./pareja)"
                else
                    fila+="|no compila"
                fi
            done
            echo "$fila"
        done
    done
done
