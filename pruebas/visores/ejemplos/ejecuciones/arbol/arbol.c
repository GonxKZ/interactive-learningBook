#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int clave;
    struct nodo *menor;
    struct nodo *mayor;
};

static void insertar(struct nodo **raiz, int clave) {
    while (*raiz != NULL) {
        raiz = clave < (*raiz)->clave ? &(*raiz)->menor : &(*raiz)->mayor;
    }
    *raiz = calloc(1, sizeof **raiz);
    if (*raiz == NULL) exit(EXIT_FAILURE);
    (*raiz)->clave = clave;
}

static void recorrer(const struct nodo *n) {
    if (n == NULL) return;
    recorrer(n->menor);
    printf("%d ", n->clave);
    recorrer(n->mayor);
}

int main(void) {
    int claves[6] = {40, 20, 60, 10, 30, 50};
    struct nodo *arbol = NULL;
    for (int i = 0; i < 6; i++) insertar(&arbol, claves[i]);
    recorrer(arbol);
    printf("\n");
    return 0;
}
