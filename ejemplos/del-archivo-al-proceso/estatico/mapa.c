#include <stdio.h>

int main(void) {
    char linea[256];
    unsigned long desde, hasta, total = 0;
    int regiones = 0;
    FILE *mapa = fopen("/proc/self/maps", "r");
    while (fgets(linea, sizeof linea, mapa)) {
        printf("%s", linea);
        sscanf(linea, "%lx-%lx", &desde, &hasta);
        total += hasta - desde;
        regiones++;
    }
    fclose(mapa);
    printf("%d regiones, %lu KiB de direcciones\n", regiones,
           total / 1024);
}
