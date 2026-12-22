#include <stdio.h>
#include <stdlib.h>

int main() {
    unsigned char *permisos = malloc(1);
    *permisos |= 1;          // enciende el bit 0; los otros siete siguen sin valor
    unsigned char copia = *permisos;

    if (copia & 1)
        puts("puede leer");
    if (copia & 2)
        puts("puede escribir");
    free(permisos);
}
