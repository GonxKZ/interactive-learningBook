# Las barreras del núcleo de Linux, en sus cabeceras de este ordenador.
cabeceras=/usr/src/linux-headers-$(uname -r)
[ -d "$cabeceras/arch/arm64" ] || cabeceras=${cabeceras%-generic}
for a in x86 arm64 riscv; do
    echo "$a"
    grep -hE '^#define __smp_(mb|rmb|wmb)\(' \
        "$cabeceras/arch/$a/include/asm/barrier.h" |
        sed -E 's/^#define __/    /; s/[\t ]+/ /g; s/^ /    /'
done
