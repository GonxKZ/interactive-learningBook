#!/bin/sh
# Compila un archivo y enseña las instrucciones de cada función que ha quedado.
rustc --edition 2024 --crate-type lib -C opt-level=2 --emit obj "$1.rs" -o "$1.o"
objdump -d --no-show-raw-insn --no-addresses -C "$1.o" | sed -n '/>:$/,$p' | grep -v '^Disassembly' | grep -v '^$'
