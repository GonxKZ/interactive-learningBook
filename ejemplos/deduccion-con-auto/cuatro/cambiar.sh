#!/usr/bin/env bash
# Cambia cada palabra de partida.cpp por las otras tres y mira si compila.
palabras=(const constexpr constinit consteval)
lineas=("4:constexpr:casillas" "5:constinit:turnos" "7:consteval:color" "13:const:jugadores")
printf '%-12s' ''
printf '%-12s' "${palabras[@]}"
echo
for entrada in "${lineas[@]}"; do
    IFS=: read -r numero suya nombre <<< "$entrada"
    printf '%-12s' "$nombre"
    for otra in "${palabras[@]}"; do
        sed "${numero}s/\b$suya\b/$otra/" partida.cpp > cambiada.cpp
        if $COMPILADOR -std=c++23 -c cambiada.cpp -o cambiada.o 2> /dev/null
        then printf 'sí          '
        else printf 'no          '
        fi
    done
    echo
done
