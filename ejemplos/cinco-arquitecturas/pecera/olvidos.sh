#!/bin/bash
# Quita, uno a uno, cada trozo que hay que escribir para tener brasas, y mira quién se da cuenta.
set -uo pipefail
opciones='-O2 -Wall -Wextra -Werror -ffp-contract=off -DCON_BRASA=1'
compila() { # el archivo que se compila y el objeto en que se deja
    case $1 in
    *.c) gcc -std=c23 $opciones -c "$1" -o "$2" ;;
    *) g++ -std=c++23 $opciones -c "$1" -o "$2" ;;
    esac
}
for f in pecera.cpp vecinas.cpp objetos.cpp variante.cpp campos.cpp ecs.cpp mezcla.cpp tabla.c; do
    compila $f "${f%.*}.o" &
done
wait
todos='pecera.o vecinas.o objetos.o variante.o campos.o ecs.o mezcla.o tabla.o'
g++ $todos -o entero
prueba() { # el programa, su archivo, el trozo que se quita y qué es
    sed -E "/region: $3( |\$)/,/endregion/d" "$2" > "sin-$2"
    if ! compila "sin-$2" otro.o 2> /dev/null; then
        dice='no compila'
    else
        g++ ${todos/$1.o/otro.o} -o otro
        ./entero "$1" 200 20 2026 4 > bien
        if ! ./otro "$1" 200 20 2026 4 > sale; then dice='compila, y al moverla se cae'
        elif cmp -s bien sale; then dice='compila, y sale lo mismo'
        else dice='compila, y salen otras partículas'
        fi
    fi
    printf '%-10s%-28s%s\n' "$1" "$4" "$dice"
} 2> /dev/null
prueba objetos objetos.cpp brasa 'la clase'
prueba objetos objetos.cpp brasa-crear 'crearla'
prueba tabla tabla.c brasa 'su función'
prueba tabla tabla.c brasa-tabla 'ponerla en la tabla'
prueba tabla tabla.c brasa-union 'su sitio en la unión'
prueba variante variante.cpp brasa 'la clase, y en el variant'
prueba variante variante.cpp brasa-crear 'crearla'
prueba campos campos.cpp brasa-arrays 'sus arrays'
prueba campos campos.cpp brasa-crear 'llenarlos'
prueba campos campos.cpp brasa 'moverlos'
prueba campos campos.cpp brasa-leer 'leerlos'
prueba campos campos.cpp brasa-empujar 'empujarlos'
prueba ecs ecs.cpp brasa 'crear su tabla'
