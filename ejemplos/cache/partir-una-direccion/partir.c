#include <stdint.h>
#include <stdio.h>

int main(void) {
    const uint64_t direcciones[] = {0x7ffd1000, 0x7ffd2000, 0x7ffd2040, 0x7ffd3fc4};
    puts("  dirección  etiqueta  conjunto  byte");
    for (int i = 0; i < 4; i++) {
        uint64_t direccion = direcciones[i];
        unsigned byte = direccion & 63;               /* los seis bits de abajo */
        unsigned conjunto = direccion >> 6 & 63;      /* los seis siguientes */
        uint64_t etiqueta = direccion >> 12;          /* todos los demás */
        printf(" 0x%08lx   0x%05lx  %8u  %4u\n", direccion, etiqueta, conjunto, byte);
    }
}
