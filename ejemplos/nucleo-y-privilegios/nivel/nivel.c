#include <stdio.h>

unsigned leer_cs(void); // las dos están en nivel.s
void seguir_con_cs(unsigned long cs);

int main(int argc, char **argv) {
    printf("cs = 0x%x, nivel %u\n", leer_cs(), leer_cs() & 3u);
    fflush(stdout);
    if (argc > 1) {
        seguir_con_cs(0x30); // el mismo número, con los dos bits a cero
        printf("cs = 0x%x, nivel %u\n", leer_cs(), leer_cs() & 3u);
    }
}
