#!/bin/bash
# Las tres funciones de Rust, comparadas instrucción a instrucción.
set -euo pipefail
rustc --edition 2024 -O -D warnings --crate-type lib --emit asm \
    -C llvm-args=-x86-asm-syntax=intel carrera.rs -o carrera.s
funcion() {
    awk -v f="$1:" '$0 == f { c = 1; next } /^\.Lfunc_end/ { c = 0 } c' carrera.s |
        grep -vE '^\s*\.(cfi|p2align)|^\.' | sed 's/\.LBB[0-9]*/.L/'
}
for f in con_match con_pregunta encadenada; do funcion $f > $f.txt; done
echo "con_match: $(wc -l < con_match.txt) instrucciones"
for f in con_pregunta encadenada; do
    cmp con_match.txt $f.txt && echo "$f: las mismas"
done
