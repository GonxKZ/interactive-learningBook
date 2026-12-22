#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    char *nota = malloc(24);
    free(nota);

    char *clave = malloc(24);
    strcpy(clave, "abracadabra");
    free(nota);

    char *chiste = malloc(24);
    strcpy(chiste, "van dos y se cae");
    printf("tu clave: %s\n", clave);
}
