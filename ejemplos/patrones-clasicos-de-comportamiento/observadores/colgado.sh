#!/bin/bash
# Lo que dice AddressSanitizer, sin direcciones ni números de proceso.
set -uo pipefail
g++ -std=c++23 -g -fsanitize=address colgado.cpp -o colgado || exit 1
./colgado 2> error.txt && exit 1
sed -nE 's/^==[0-9]+==(ERROR: AddressSanitizer: [a-z-]+).*/\1/p
         s/^(READ of size [0-9]+).*/  \1/p
         s/^(freed by|previously allocated by) thread T0 here:/  \1/p
         s/^ +#[0-9]+ 0x[0-9a-f]+ in (.*) [^ ]*\/(lienzo.hpp|colgado.cpp):([0-9]+).*/    \2:\3  \1/p' \
    error.txt
