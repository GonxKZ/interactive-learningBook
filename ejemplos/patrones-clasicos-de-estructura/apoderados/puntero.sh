#!/bin/bash
# Lo que se compila para leer la vida de un personaje con tres punteros.
set -euo pipefail
g++ -std=c++23 -O2 -c puntero.cpp
objdump -d -C --no-show-raw-insn --no-addresses puntero.o |
    awk '/^<vida/ { sub(/^<vida\(/, ""); sub(/\)>:$/, ""); print; dentro = 1; next }
         /^$/ { dentro = 0 }
         dentro && !/nop|endbr64|xchg/ { print "  " $0 }' | tr '\t' ' '
