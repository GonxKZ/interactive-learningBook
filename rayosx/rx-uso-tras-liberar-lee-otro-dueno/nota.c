#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    char *nota = malloc(32);
    strcpy(nota, "comprar pan");
    puts(nota);
    free(nota);

    char *clave = malloc(32);
    strcpy(clave, "abracadabra");
    puts(nota);
    free(clave);
}
