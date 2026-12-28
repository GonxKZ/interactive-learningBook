#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[]) {
    int megas = atoi(argv[1]);
    char *nota = malloc(24);
    strcpy(nota, "comprar pan");
    free(nota);

    for (int i = 0; i < megas; i++)
        free(malloc(1 << 20));

    char *clave = malloc(24);
    strcpy(clave, "abracadabra");
    printf("la nota empieza por %c\n", nota[0]);
    free(clave);
}
