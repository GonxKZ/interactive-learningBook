#define _GNU_SOURCE
#include "maquina.h"
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

static const unsigned char sumar[] = {
#embed "sumar.bin"
};
static const unsigned char preguntar[] = {
#embed "preguntar.bin"
};
static const unsigned char apuntar[] = {
#embed "apuntar.bin"
};

// region: cuenta
// Cuántas veces ha salido del invitado, según la cuenta que lleva KVM.
static void leer(int fd, void *donde, size_t bytes, size_t desde) {
    if (pread(fd, donde, bytes, (off_t)desde) < 0) err(1, "leer");
}

static unsigned long long salidas(int procesador) {
    int fd = pedir(procesador, KVM_GET_STATS_FD, nullptr);
    struct kvm_stats_header cabecera;
    leer(fd, &cabecera, sizeof cabecera, 0);
    size_t paso = sizeof(struct kvm_stats_desc) + cabecera.name_size;
    struct kvm_stats_desc *cual = malloc(paso);
    for (unsigned i = 0; i < cabecera.num_desc; i++) {
        leer(fd, cual, paso, cabecera.desc_offset + i * paso);
        if (strcmp(cual->name, "exits") == 0) {
            unsigned long long cuenta;
            leer(fd, &cuenta, sizeof cuenta,
                 cabecera.data_offset + cual->offset);
            return cuenta;
        }
    }
    return 0;
}
// endregion

// region: probar
static void probar(const char *que, const void *codigo, size_t largo) {
    struct maquina m = arrancar(1 << 20, codigo, largo);
    pedir(m.procesador, KVM_RUN, nullptr);
    if (m.salida->exit_reason != KVM_EXIT_HLT) errx(1, "no se ha dormido");
    printf("%5llu salidas, %s\n", salidas(m.procesador), que);
}

int main(void) {
    probar("un millón de sumas", sumar, sizeof sumar);
    probar("mil veces cpuid", preguntar, sizeof preguntar);
    probar("512 entradas en su tabla", apuntar, sizeof apuntar);
}
// endregion
