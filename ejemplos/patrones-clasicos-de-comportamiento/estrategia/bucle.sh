#!/bin/bash
# Las instrucciones del bucle de fila_virtual, sin sus direcciones.
set -euo pipefail
g++ -std=c++23 -O2 -c filas.cpp
objdump -d --no-show-raw-insn --no-addresses filas.o |
    awk '/^<.*fila_virtual/ { dentro = 1; next } /^$/ { dentro = 0 }
         dentro && /\(%r12\),%rax/ { bucle = 1 }
         dentro && bucle { print "  " $0; if (/jne|ja|jb/) exit }' |
    tr '\t' ' '
