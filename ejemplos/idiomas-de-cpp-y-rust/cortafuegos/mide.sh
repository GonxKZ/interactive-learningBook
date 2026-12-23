#!/bin/bash
# La misma clase, escrita de las dos maneras.
set -euo pipefail
for v in a-la-vista escondido; do
    cp $v.hpp emisor.hpp
    g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror mide.cpp -o mide
    echo "$v: $(./mide)"
done
