#!/bin/bash
# El código de las dos llamadas, compilado como para entregar.
set -euo pipefail
g++ -std=c++23 -O2 -DNDEBUG -fcf-protection=none -Wall -Wextra -Wpedantic \
    -Werror -c llama.cpp -o llama.o
funcion() { # nombre
    objdump -d --no-show-raw-insn --no-addresses -M intel llama.o | c++filt |
        awk -v n="<$1" 'index($0, n) == 1 { c = 1; next } /^$/ { c = 0 } c' |
        sed 's/^\t/    /; s/[ \t]*$//' | grep -v nop
}
funcion con_publica > publica.txt
funcion con_nvi > nvi.txt
echo 'con_publica' && cat publica.txt
cmp publica.txt nvi.txt && echo 'con_nvi: las mismas dos instrucciones'
