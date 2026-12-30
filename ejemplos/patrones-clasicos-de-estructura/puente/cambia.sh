#!/bin/bash
# El juego se compila con la versión 1. Después se cambia la biblioteca.
set -euo pipefail
export ASAN_OPTIONS=detect_leaks=0
g() { g++ -std=c++23 -g -fsanitize=address -fno-omit-frame-pointer "$@"; }
prueba() { # nombre, cabecera
    g -DCABECERA="\"$2\"" -c juego.cpp -o "juego-$1.o"
    for version in UNO DOS; do
        g -D$version -shared -fPIC "$1.cpp" -o libmapa.so
        [ $version = DOS ] || g "juego-$1.o" -L. -lmapa -Wl,-rpath,. -o "juego-$1"
        echo "$1, con la biblioteca $version"
        "./juego-$1" 2> error.txt ||
            sed -nE 's/^==[0-9]+==(ERROR: AddressSanitizer: [a-z-]+).*/  \1/p
                     s/^(WRITE of size [0-9]+).*/  \1/p
                     s/^ +#0 0x[0-9a-f]+ in ([A-Za-z:]+\(\)).*\/([a-z]+\.cpp:[0-9]+).*/  \1, en \2/p' \
                error.txt | head -3
    done
}
prueba directo directo-1.hpp
prueba puente puente.hpp
