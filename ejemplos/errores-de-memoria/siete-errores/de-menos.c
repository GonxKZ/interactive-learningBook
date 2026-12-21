#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    const char *texto = "hola";
    char *copia = malloc(strlen(texto));
    strcpy(copia, texto);
    puts(copia);
    free(copia);
}
