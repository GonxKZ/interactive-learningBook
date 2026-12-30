#define _GNU_SOURCE
#include <link.h>
#include <stdio.h>
#include <string.h>

// Busca la biblioteca de C que este programa tiene cargada y cuenta
// los bytes que valen c3 en sus zonas ejecutables.
static int mira(struct dl_phdr_info *archivo, size_t, void *) {
    if (strstr(archivo->dlpi_name, "libc.so") == nullptr) return 0;
    long bytes = 0, valen_c3 = 0;
    for (int i = 0; i < archivo->dlpi_phnum; i += 1) {
        const ElfW(Phdr) *zona = &archivo->dlpi_phdr[i];
        if (zona->p_type != PT_LOAD || !(zona->p_flags & PF_X)) continue;
        const unsigned char *codigo =
            (unsigned char *)(archivo->dlpi_addr + zona->p_vaddr);
        bytes += zona->p_memsz;
        for (size_t j = 0; j < zona->p_memsz; j += 1)
            valen_c3 += codigo[j] == 0xc3;
    }
    printf("%ld bytes de código, y %ld valen c3\n", bytes, valen_c3);
    return 1;
}

int main(void) { dl_iterate_phdr(mira, nullptr); }
