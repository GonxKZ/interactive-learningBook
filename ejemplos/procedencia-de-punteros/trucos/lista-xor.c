#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int dato;
    uintptr_t enlaces;          // la dirección del anterior XOR la del siguiente
};

int main(void) {
    struct nodo *nodos[4];
    for (int i = 0; i < 4; i++) {
        nodos[i] = malloc(sizeof *nodos[i]);
        if (nodos[i] == nullptr) return 1;
        nodos[i]->dato = (i + 1) * 10;
    }
    for (int i = 0; i < 4; i++) {
        uintptr_t anterior = i > 0 ? (uintptr_t)nodos[i - 1] : 0;
        uintptr_t siguiente = i < 3 ? (uintptr_t)nodos[i + 1] : 0;
        nodos[i]->enlaces = anterior ^ siguiente;
    }

    uintptr_t anterior = 0;
    struct nodo *p = nodos[0];
    while (p != nullptr) {
        printf("%d ", p->dato);
        uintptr_t siguiente = p->enlaces ^ anterior;
        anterior = (uintptr_t)p;
        p = (struct nodo *)siguiente;
    }
    puts("");
    for (int i = 0; i < 4; i++)
        free(nodos[i]);
}
