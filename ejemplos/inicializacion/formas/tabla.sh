#!/bin/sh
# «--», no compila. «?», no tiene ningún valor que se pueda leer.
printf '%-14s%-8s%-8s%-8s%s\n' '' int Punto Texto Lista
for forma in '' '{}' '(65)' '{65}' ' = 65' ' = {65}'; do
    fila=$(printf '%-13s' "T x$forma;")
    for tipo in int Punto Texto Lista; do
        orden="$1 -std=c++23 -DTIPO=$tipo"
        if ! $orden "-DFORMA=$forma" forma.cpp -o p 2>/dev/null
        then celda='--'
        elif [ -z "$forma" ] && ! $orden -DFORMA= -DCOMPROBAR \
            -fsyntax-only forma.cpp 2>/dev/null; then celda='?'
        else celda=$(./p); fi
        fila="$fila $(printf '%-7s' "$celda")"
    done
    echo "$fila" | sed 's/ *$//'
done
