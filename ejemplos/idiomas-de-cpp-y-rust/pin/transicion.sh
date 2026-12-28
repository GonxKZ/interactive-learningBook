#!/bin/bash
# Cambiar de estado con tipos y escribir en el registro a mano, compilado
# para entregar.
set -euo pipefail
rustc --edition 2024 -O -D warnings --emit asm \
    -C llvm-args=-x86-asm-syntax=intel transicion.rs
grep -vE '^\s*\.|^\.L|^$' transicion.s
