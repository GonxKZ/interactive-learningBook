#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct jugador {
    int puntos;
    double media;
    char *nombre;
};

struct jugador *fichar(const char *nombre, int puntos) {
    struct jugador *j = malloc(sizeof(struct jugador));
    j->puntos = puntos;
    j->nombre = malloc(strlen(nombre) + 1);
    strcpy(j->nombre, nombre);
    return j;
}

void despedir(struct jugador *j) {
    free(j->nombre);
    free(j);
}

int main(void) {
    struct jugador *ana = fichar("Ana", 12);
    printf("%s lleva %d puntos\n", ana->nombre, ana->puntos);
    despedir(ana);
}
