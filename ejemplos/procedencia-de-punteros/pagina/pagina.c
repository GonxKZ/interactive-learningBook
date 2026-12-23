#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

enum { TAMANO_PAGINA = 4096 };

struct pagina {
    int huecos;                 // cuántos quedan por dar
    int usados;
    int tamano;                 // lo que mide cada hueco
};

struct pagina *crear_pagina(int tamano) {
    struct pagina *p = aligned_alloc(TAMANO_PAGINA, TAMANO_PAGINA);
    if (p == nullptr) exit(EXIT_FAILURE);
    *p = (struct pagina){.huecos = (TAMANO_PAGINA - 64) / tamano, .tamano = tamano};
    return p;
}

void *pedir(struct pagina *p) {
    if (p->huecos == 0)
        return nullptr;
    p->huecos--;
    return (char *)p + 64 + p->tamano * p->usados++;
}

struct pagina *pagina_de(void *bloque) {
    return (struct pagina *)((uintptr_t)bloque & ~(uintptr_t)(TAMANO_PAGINA - 1));
}

int main(void) {
    struct pagina *chicos = crear_pagina(32);
    struct pagina *grandes = crear_pagina(256);
    pedir(chicos);
    void *a = pedir(chicos);
    void *b = pedir(grandes);
    printf("a mide %d, b mide %d\n", pagina_de(a)->tamano, pagina_de(b)->tamano);
    free(chicos);
    free(grandes);
}
