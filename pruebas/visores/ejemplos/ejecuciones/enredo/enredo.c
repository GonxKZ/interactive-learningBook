#include <stdio.h>
#include <stdlib.h>

enum { NODOS = 32 };

struct nodo {
    int numero;
    struct nodo *siguiente;
    struct nodo *salto;
};

int main(void) {
    struct nodo *nodos[NODOS];
    for (int i = 0; i < NODOS; i++) {
        nodos[i] = malloc(sizeof *nodos[i]);
        if (nodos[i] == NULL) return EXIT_FAILURE;
        nodos[i]->numero = i;
    }
    // Cada nodo apunta al siguiente y salta a otro lejano, así que los punteros se cruzan.
    for (int i = 0; i < NODOS; i++) {
        nodos[i]->siguiente = nodos[(i + 1) % NODOS];
        nodos[i]->salto = nodos[(i * 13 + 5) % NODOS];
    }
    // region: recorrido
    int vistos = 0;
    for (struct nodo *p = nodos[0]; vistos < 4; p = p->salto, vistos++) printf("%d ", p->numero);
    printf("\n");
    // endregion
    for (int i = 0; i < NODOS; i++) free(nodos[i]);
    return 0;
}
