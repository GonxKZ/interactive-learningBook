#include <stdlib.h>
#include <string.h>

char *duplicar(const char *texto) {
    char *copia = malloc(strlen(texto) + 1);
    return strcpy(copia, texto);
}
