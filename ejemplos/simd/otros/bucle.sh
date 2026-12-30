# Compila para otro procesador y enseña la función, sin las líneas que son para el ensamblador.
clang -std=c23 -O2 -ffreestanding -fno-asynchronous-unwind-tables -S "$@" escala.c -o - |
  sed -n '/^suma_escalada:/,/^\.Lfunc_end/p' | sed 's/[ \t]*\(\/\/\|#\) .*//' | grep -v '^\s*\.\(cfi\|size\|p2align\|variant\)\|func_end\|^\s*$'
