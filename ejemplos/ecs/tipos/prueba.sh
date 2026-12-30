#!/bin/bash
# Compila la biblioteca y el programa con los símbolos a la vista o escondidos,
# y con los tipos numerados por orden o por su nombre.
set -euo pipefail
opciones="-std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror"
for modo in "$@"; do
    if [[ $modo == por-nombre ]]; then opciones+=" -DPOR_NOMBRE"; continue; fi
    if [[ $modo == a-la-vista ]]; then ve=default; else ve=hidden; fi
    g++ $opciones -fvisibility=$ve -fPIC -shared nube.cpp -o libnube.so
    g++ $opciones -fvisibility=$ve juego.cpp -L. -lnube -Wl,-rpath,. -o juego
    echo "$modo: $(./juego)"
done
