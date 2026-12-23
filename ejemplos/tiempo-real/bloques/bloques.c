#include <stddef.h>
#include <stdio.h>

static int pasos;                        // cuántos sitios se han mirado

// region: bolsa
/** Mientras está libre, un bloque guarda dentro la dirección del siguiente libre. */
typedef union Bloque {
    union Bloque *siguiente;
    unsigned char datos[64];
} Bloque;

enum { BLOQUES = 1000 };
static Bloque bolsa[BLOQUES];
static Bloque *libre;

static void preparar(void) {
    for (int i = 0; i < BLOQUES; i++) {
        bolsa[i].siguiente = libre;
        libre = &bolsa[i];
    }
}

static void *pedir(void) {
    Bloque *b = libre;
    pasos++;
    if (b != NULL) libre = b->siguiente;
    return b;                            // NULL si no quedan
}

static void soltar(void *p) {
    Bloque *b = p;
    b->siguiente = libre;
    libre = b;
}
// endregion

// region: huecos
/** Un repartidor de tamaños distintos tiene que buscar un hueco en el que quepa. */
static int buscar(const size_t *huecos, int cuantos, size_t pide) {
    for (int i = 0; i < cuantos; i++) {
        pasos++;
        if (huecos[i] >= pide) return i;
    }
    return -1;
}
// endregion

int main(void) {
    static size_t huecos[1001];
    puts("huecos libres   los que mira la búsqueda   los que mira la bolsa");
    preparar();
    for (int cuantos = 10; cuantos <= 1000; cuantos *= 10) {
        for (int i = 0; i < cuantos; i++) huecos[i] = 16;   // restos pequeños
        huecos[cuantos] = 4096;                             // y al final, uno grande
        pasos = 0;
        buscar(huecos, cuantos + 1, 64);
        int buscando = pasos;
        pasos = 0;
        soltar(pedir());
        printf("%13d %26d %23d\n", cuantos + 1, buscando, pasos);
    }
    int dados = 0;
    while (pedir() != NULL) dados++;
    printf("la bolsa da %d bloques y después dice que no hay\n", dados);
}
