#!/bin/bash
# Instrucciones por encender una chispa y apagar otra, con mil encendidas.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror coste.cpp -o coste
gasta() {
    valgrind --tool=callgrind --callgrind-out-file=/dev/null ./coste "$1" "$2" 2>&1 |
        sed -n 's/.*Collected : //p'
}
for que in new reserva; do
    printf '%-10s%8.1f\n' "$que" "$((($(gasta $que 210000) - $(gasta $que 110000)) / 10000))e-1"
done
