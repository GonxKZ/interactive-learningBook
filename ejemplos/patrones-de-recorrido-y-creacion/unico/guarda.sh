#!/bin/bash
# Lo que se ejecuta para pedir el único, cuando ya está hecho.
set -euo pipefail
g++ -std=c++23 -O2 -DCON_FUNCION -c registro.cpp
objdump -d -C --no-show-raw-insn --no-addresses registro.o |
    awk '/^<el_registro\(\)>/ { dentro = 1; next } /^$/ { dentro = 0 }
         dentro && !/nop/ { print "  " $0; if (/ret/) exit }' |
    sed -E 's/# .*//; s/[0-9a-f]*x?0?\(%rip\)/(%rip)/' | tr '\t' ' '
