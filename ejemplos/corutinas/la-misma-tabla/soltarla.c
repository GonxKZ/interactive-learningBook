#define _GNU_SOURCE
#include "corutina.h"

static int sin_devolver;
static void *pide(size_t bytes) { sin_devolver++; return malloc(bytes); }
static void devuelve(void *que) { sin_devolver--; free(que); }

static void cuenta(void) {
    int *notas = pide(1000);
    for (int i = 0; i < 3; i++) {
        notas[i] = i;
        cede(notas[i]);
    }
    devuelve(notas);                 // aquí solo se llega si alguien la hace seguir
}

static void tabla(void *) {
    for (int fila = 0; fila < 2; fila++) cuenta();
}

int main(void) {
    corutina *entera = crea(tabla, NULL);
    while (sigue(entera)) {}
    tira(entera);
    printf("la que ha acabado deja %d peticiones sin devolver\n", sin_devolver);

    corutina *a_medias = crea(tabla, NULL);
    sigue(a_medias);
    tira(a_medias);
    printf("la que se ha tirado a medias deja %d\n", sin_devolver);
}
