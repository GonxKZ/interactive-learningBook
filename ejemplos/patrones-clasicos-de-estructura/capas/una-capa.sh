#!/bin/bash
# Lo que ejecuta ConClave::pon para pasarle el byte a la siguiente.
set -euo pipefail
g++ -std=c++23 -O2 -c capa.cpp
objdump -d -C --no-show-raw-insn --no-addresses capa.o |
    awk '/^<ConClave::pon/ { dentro = 1; next } /^$/ { dentro = 0 }
         dentro && !/nop/ { print "  " $0 }' | tr '\t' ' '
