for destino in x86_64 aarch64 riscv64 powerpc64 s390x; do
    clang -std=c23 -ffreestanding --target=$destino-linux-gnu -c numero.c -o numero.o
    printf '%-10s %s\n' $destino "$(llvm-objdump -s -j .rodata numero.o | tail -1 | cut -c7-14)"
done
