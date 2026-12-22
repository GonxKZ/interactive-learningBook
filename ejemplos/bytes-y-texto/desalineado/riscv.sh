for opcion in -mstrict-align -mno-strict-align; do
    echo "con $opcion"
    clang -std=c23 -O2 -ffreestanding --target=riscv64-linux-gnu $opcion -S -o - copiar.c |
        grep -v '^[[:space:]]*[.#]' | sed 's/[[:space:]]*#.*//'
done
