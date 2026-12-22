#include <stdio.h>
#include <stdlib.h>

void cambia(void **guarda, void *sigue);

static void *cima[3];  // dónde ha dejado la pila cada uno; el 0 es main

static void uno(void) {
    for (int i = 1;; i++) {
        printf("uno, vuelta %d\n", i);
        cambia(&cima[1], cima[2]);
    }
}

static void dos(void) {
    for (int i = 1; i <= 3; i++) {
        printf("        dos, vuelta %d\n", i);
        cambia(&cima[2], cima[1]);
    }
    cambia(&cima[2], cima[0]);
}

// region: prepara
/* Una pila nueva que parece la de alguien que ya hubiera llamado a `cambia`. */
static void *prepara(void (*empieza)(void)) {
    size_t tamano = 65536;
    void **p = (void **)((char *)aligned_alloc(16, tamano) + tamano);
    *--p = nullptr;                // relleno, para que la pila quede alineada
    *--p = (void *)empieza;        // adonde volverá el ret de cambia
    for (int i = 0; i < 6; i++) *--p = nullptr;  // los seis registros
    return p;
}

int main(void) {
    cima[1] = prepara(uno);
    cima[2] = prepara(dos);
    cambia(&cima[0], cima[1]);
    puts("main otra vez");
    return 0;
}
// endregion
