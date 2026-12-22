#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void entrar(void) {
    char *datos = malloc(40);
    strcpy(datos, "usuario: ana, clave: abracadabra");
    free(datos);
}

int main(void) {
    entrar();
    char *nota = malloc(40);
    puts(nota + 16);
    free(nota);
}
