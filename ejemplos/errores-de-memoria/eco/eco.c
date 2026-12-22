#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void responder(const char *mensaje, int largo) {
    for (int i = 0; i < largo; i++) {
        char c = mensaje[i];
        putchar(c >= ' ' && c <= '~' ? c : '.');
    }
    putchar('\n');
}

int main(void) {
    char *mensaje = malloc(24);
    char *secreto = malloc(24);
    strcpy(mensaje, "HOLA");
    strcpy(secreto, "clave: abracadabra");

    responder(mensaje, 4);
    responder(mensaje, 50);
    free(secreto);
    free(mensaje);
}
