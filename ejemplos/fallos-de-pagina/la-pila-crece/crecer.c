#include <stdio.h>
#include <string.h>

static void pila(const char *cuando) {
    char linea[256];
    long kib = 0;
    FILE *f = fopen("/proc/self/status", "r");
    while (f && fgets(linea, sizeof linea, f)) sscanf(linea, "VmStk: %ld", &kib);
    if (f) fclose(f);
    printf("%-22s la región de la pila mide %4ld KiB\n", cuando, kib);
}

static void bajar(void) {
    char grande[1024 * 1024];
    memset(grande, 1, sizeof grande);
    __asm__ volatile("" : : "r"(grande));
    pila("dentro de bajar");
}

int main(void) {
    pila("al empezar");
    bajar();
    pila("al volver");
}
