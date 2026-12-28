#!/bin/bash
# Lo que cuesta cada programa con 6000 partículas. Los bytes, tal como se los piden al montón, y lo
# demás, por partícula y fotograma, contado por valgrind con una caché de 32 KB y líneas de 64 bytes.
set -euo pipefail
N=6000
gcc -std=c23 -O2 -Wall -Wextra -Werror -ffp-contract=off -c tabla.c
g++ -std=c++23 -O2 -Wall -Wextra -Werror -ffp-contract=off cuentas.cpp vecinas.cpp objetos.cpp \
    variante.cpp campos.cpp ecs.cpp mezcla.cpp tabla.o -o cuentas
fila() { # nombre, programa, función que se mide y lo que se le añada
    read -r peticiones bytes < <(./cuentas "$2" $N 0 ${4:-})
    valgrind --tool=callgrind --callgrind-out-file=gasto --toggle-collect="$3" --branch-sim=yes \
        --cache-sim=yes --I1=32768,8,64 --D1=32768,8,64 --LL=16777216,16,64 \
        ./cuentas "$2" $N 1 ${4:-} > /dev/null 2>&1
    awk -v nombre="$1" -v peticiones="$peticiones" -v bytes="$bytes" -v n=$N '
        /^events:/ { for (i = 2; i <= NF; ++i) columna[$i] = i }
        /^(totals|summary):/ {
            printf "%-20s%10d%8.1f%16.0f%10.2f%9.2f\n", nombre, peticiones, bytes / n,
                $columna["Ir"] / n, $columna["Bi"] / n, ($columna["D1mr"] + $columna["D1mw"]) / n
            exit
        }' gasto
}
export LC_ALL=C.UTF-8
echo 'programa            peticiones   bytes  instrucciones  por tabla  líneas'
fila 'objetos' objetos objetos_fotograma
fila 'objetos barajados' objetos objetos_fotograma barajados
fila 'tabla en C' tabla tabla_fotograma
fila 'variant' variante variante_fotograma
fila 'un array por campo' campos campos_fotograma
fila 'ECS' ecs ecs_fotograma
