#include <stdio.h>
#include <stdint.h>

int cuenta = 7;

int doble(int x) { return 2 * x; }

void permisos(const char *nombre, uintptr_t direccion) {
    FILE *mapa = fopen("/proc/self/maps", "r");
    unsigned long desde, hasta;
    char letras[5];
    char linea[512];
    while (mapa != NULL && fgets(linea, sizeof linea, mapa) != NULL)
        if (sscanf(linea, "%lx-%lx %4s", &desde, &hasta, letras) == 3
            && desde <= direccion && direccion < hasta)
            printf("%-8s %s\n", nombre, letras);
    if (mapa != NULL)
        fclose(mapa);
}

int main(void) {
    int local = 3;
    permisos("doble", (uintptr_t)doble);
    permisos("cuenta", (uintptr_t)&cuenta);
    permisos("local", (uintptr_t)&local);
    return 0;
}
