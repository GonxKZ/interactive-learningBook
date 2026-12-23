#!/bin/bash
# Cómo queda la memoria cuando ya no hay ninguna chispa, en KB. Al pool se le
# da la misma que ha necesitado el montón.
set -euo pipefail
g++ -std=c++23 -O2 -Wall -Wextra -Wpedantic -Werror monton.cpp -o monton
echo ' cada  chispas    montón    pool    libre   trozos  el mayor'
for cada in 1 4 20; do
    con_new=$(./monton new "$cada")
    echo "$con_new"
    ./monton pool "$cada" "$(awk '{print $3}' <<< "$con_new")"
done
