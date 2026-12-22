#!/bin/sh
# Compila medidas.c para cada máquina y lee los números que ha dejado.
echo "                  struct  double  alineación  b en  c en"
for maquina in "$@"; do
    clang -std=c23 -ffreestanding -target "$maquina" -c medidas.c
    llvm-objcopy-21 -O binary -j .rodata medidas.o medidas.bin
    printf '%-18s' "$maquina"
    od -An -v -tu1 -w5 medidas.bin |
        awk '{ printf "%6d%8d%12d%6d%6d\n", $1, $2, $3, $4, $5 }'
done
