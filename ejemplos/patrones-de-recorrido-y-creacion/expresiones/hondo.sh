#!/bin/bash
# Una suma muy larga, con la pila de 8 MB que da Linux.
set -uo pipefail
ulimit -c 0
ulimit -s 8192
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror hondo.cpp -o hondo
for f in array objetos variant; do
    { ./hondo $f; } 2> /dev/null
    estado=$?
    [ $estado -gt 128 ] && printf '%-8s acaba con la señal %s\n' \
        $f "$(kill -l $estado)"
done
true
