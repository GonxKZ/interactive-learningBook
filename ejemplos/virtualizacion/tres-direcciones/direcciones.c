#define _GNU_SOURCE
#include "maquina.h"
#include <stdio.h>

static const unsigned char invitado[] = {
#embed "invitado.bin"
};
enum { RAM = 2 << 20 };
static const uint64_t VIRTUAL = 0x555555558010;

// region: tablas
// Las tablas que escribiría el sistema operativo invitado, con los mismos
// números que en «De una dirección a un sitio en la RAM».
static void tablas_del_invitado(unsigned char *ram) {
    uint64_t *tabla = (uint64_t *)ram;
    tabla[0x1550 / 8] = 0x4003; // PML4, línea 170
    tabla[0x4aa8 / 8] = 0x2003; // PDPT, línea 341
    tabla[0x2550 / 8] = 0x7003; // PD, línea 170
    tabla[0x7ac0 / 8] = 0x9a003; // PT, línea 344
}
// endregion

int main(void) {
    struct maquina m = arrancar(RAM, invitado, sizeof invitado);
    tablas_del_invitado(m.ram);
    *(uint64_t *)(m.ram + 0x9a010) = 41;

    // region: seguir
    struct kvm_translation bajada = {.linear_address = VIRTUAL};
    pedir(m.procesador, KVM_TRANSLATE, &bajada);
    unsigned char *aqui = m.ram + bajada.physical_address;
    printf("virtual del invitado   %#lx\n", VIRTUAL);
    printf("«física» del invitado  %#llx\n", bajada.physical_address);
    printf("virtual del anfitrión  %p\n", (void *)aqui);
    // endregion

    // region: mudar
    pedir(m.procesador, KVM_RUN, nullptr);
    printf("el invitado ha sumado, y aquí se lee %lu\n",
           *(uint64_t *)aqui);

    // Mudanza: la misma dirección «física» pasa a estar en otro marco.
    unsigned char *pagina = m.ram + 0x9a000;
    unsigned char *otra = mmap(nullptr, 4096, PROT_READ | PROT_WRITE,
                               MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    memcpy(otra, pagina, 4096);
    mremap(otra, 4096, 4096, MREMAP_MAYMOVE | MREMAP_FIXED, pagina);

    pedir(m.procesador, KVM_RUN, nullptr);
    printf("tras la mudanza, sigue sumando: %lu\n", *(uint64_t *)aqui);
    // endregion
}
