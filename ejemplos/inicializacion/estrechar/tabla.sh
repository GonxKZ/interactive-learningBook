#!/bin/sh
# prueba <tipo> <valor>: qué contesta cada compilador
prueba() {
    fila=$(printf '%-10s %-12s' "$1" "{$2}")
    for c in g++ clang++; do
        orden="$c -std=c++23 -fsyntax-only -DTIPO=$1 -DVALOR=$2 cabe.cpp"
        if ! $orden 2>avisos; then r=error
        elif grep -q arrowing avisos; then r=aviso
        else r=vale; fi
        fila="$fila $(printf '%-6s' $r)"
    done
    echo "$fila" | sed 's/ *$//'
}
printf '%-23s %-6s %s\n' '' GCC Clang
prueba int 12.0
prueba int 3.7
prueba char 65
prueba char 300
prueba char n
prueba unsigned -1
prueba float 0.1
prueba float 1e300
prueba float 16777217
prueba double n
prueba long n
prueba bool p
