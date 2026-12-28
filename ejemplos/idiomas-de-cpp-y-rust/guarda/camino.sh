#!/bin/bash
# Lo que se ejecuta si no falla nada. Lo que solo se usa cuando hay una
# excepción lo pone GCC aparte, en `.text.unlikely`, y aquí no se cuenta.
set -euo pipefail
g++ -std=c++23 -O2 -fcf-protection=none -Wall -Wextra -Wpedantic -Werror \
    -c tres.cpp -o tres.o
funcion() { # nombre
    objdump -d -j .text --no-show-raw-insn --no-addresses -M intel tres.o | c++filt |
        awk -v n="<$1" 'index($0, n) == 1 { c = 1; next } /^$/ { c = 0 } c; /ret/ { c = 0 }' |
        sed 's/^\t/    /; s/ *<.*//; s/[ \t]*$//' | grep -v nop
}
for f in a_mano con_exit con_fail; do
    funcion $f > $f.txt
    echo "$f: $(wc -l < $f.txt) instrucciones, $(grep -c call $f.txt) llamadas"
done
cmp a_mano.txt con_exit.txt && echo 'las dos primeras son iguales'
