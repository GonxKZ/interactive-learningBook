#include <stdlib.h>
#include <string.h>

char *copiar(const char *texto) {
    char *copia = malloc(strlen(texto) + 1);
    strcpy(copia, texto);
    return copia;
}

int main(void) {
    char *nombre = copiar("Ada");
    nombre = copiar("Grace");
    free(nombre);
    return 0;
}
