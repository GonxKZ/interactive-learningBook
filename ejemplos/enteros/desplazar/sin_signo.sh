# Compila las dos funciones para tres procesadores y deja solo las etiquetas y las instrucciones.
for cual in x86_64 aarch64 riscv64; do
    echo "== $cual"
    clang --target=$cual-linux-gnu -std=c23 -O2 -S -o - \
        -fno-asynchronous-unwind-tables sin_signo.c |
        sed -n -E 's/^(mitad|desplazado):.*/\1:/p; /^\t[a-z]/p'
done
