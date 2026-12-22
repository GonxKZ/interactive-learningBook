#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void saludar(const char *nombre) {
    char *copia = malloc(strlen(nombre) + 1);
    strcpy(copia, nombre);
    puts(copia);
}

int main(void) {
    saludar("Ana");
    saludar("Luis");
}
