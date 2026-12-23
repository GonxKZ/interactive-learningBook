#define _GNU_SOURCE
#include "maquina.h"
#include <stdio.h>
#include <unistd.h>

static const unsigned char invitado[] = {
#embed "invitado.bin"
};

// La memoria que ocupa de verdad este proceso, en MiB.
static double residente(void) {
    long paginas = 0;
    FILE *cuenta = fopen("/proc/self/statm", "r");
    if (fscanf(cuenta, "%*d %ld", &paginas) != 1) err(1, "statm");
    fclose(cuenta);
    return paginas / 256.0;
}

// region: atender
static void seguir(struct maquina m, const char *que) {
    while (pedir(m.procesador, KVM_RUN, nullptr) == 0) {
        struct kvm_run *s = m.salida;
        if (s->exit_reason == KVM_EXIT_HLT) break;
        if (s->exit_reason != KVM_EXIT_IO) errx(1, "salida rara");
        uint32_t *dato = (uint32_t *)((char *)s + s->io.data_offset);
        if (s->io.port == 0x90) *dato = 8192; // queremos 32 MiB
        if (s->io.port == 0x91)
            madvise(m.ram + *dato * 4096ul, 4096, MADV_DONTNEED);
        if (s->io.port == 0x92)
            printf("          en esa página lee %u\n", *dato);
    }
    printf("%4.0f MiB, %s\n", residente(), que);
}
// endregion

int main(void) {
    struct maquina m = arrancar(64 << 20, invitado, sizeof invitado);
    printf("%4.0f MiB, recién creada\n", residente());
    seguir(m, "el invitado escribe en 48 MiB");
    seguir(m, "el invitado ha liberado 40");
    seguir(m, "el globo se ha quedado con 32");
    seguir(m, "el invitado ha tocado una del globo");
}
