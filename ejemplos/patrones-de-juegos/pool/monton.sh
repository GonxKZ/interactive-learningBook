#!/bin/bash
# Cómo queda el montón cuando ya no hay ninguna chispa. En KB.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror monton.cpp -o monton
echo 'chispas  algo se queda     mide     libre   trozos  el mayor'
for cada in 1 4 20; do ./monton new "$cada"; done
for cada in 1 4 20; do ./monton pool "$cada"; done
