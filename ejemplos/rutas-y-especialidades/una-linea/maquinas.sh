# La misma línea para cinco máquinas distintas. Se quitan las directivas y los comentarios del ensamblador.
for maquina in x86_64-linux-gnu aarch64-linux-gnu riscv64-linux-gnu nvptx64-nvidia-cuda wasm32; do
    echo "== $maquina"
    clang -std=c23 -O2 -S --target=$maquina -o - linea.c |
        sed -n '/^doble_mas:/,/^\.Lfunc\|end_function/p; /^{/,/^}/p' |
        grep -v '^\.L\|:\|end_function\|[{}]\|\.cfi\|\.functype\|\.reg\|^ *#\|^ *//\|^$'
done
