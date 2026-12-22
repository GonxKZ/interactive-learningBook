#include <stdio.h>

// Escribe la línea de /proc/self/maps cuya región contiene esa dirección.
static void donde(const char *que, const void *direccion) {
    unsigned long buscada = (unsigned long)direccion;
    unsigned long desde, hasta;
    char linea[256];
    FILE *mapa = fopen("/proc/self/maps", "r");
    while (fgets(linea, sizeof linea, mapa)) {
        sscanf(linea, "%lx-%lx", &desde, &hasta);
        if (desde <= buscada && buscada < hasta)
            printf("%-9s%s", que, linea);
    }
    fclose(mapa);
}
