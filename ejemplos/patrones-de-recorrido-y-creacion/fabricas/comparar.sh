#!/bin/bash
# Los mismos monstruos con una clase por guarida y con una tabla.
set -euo pipefail
g() { g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror "$1.cpp" -o "$1" && "./$1"; }
echo "con clases:   $(g con_clases)"
echo "con la tabla: $(g con_tabla)"
