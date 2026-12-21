#include <stdio.h>
#include <stdlib.h>

// Cada nodo guarda un número y la dirección del siguiente.
struct nodo {
    int valor;
    struct nodo *siguiente;
};

// region: anadir
static struct nodo *anadir(struct nodo *cabeza, int valor) {
    struct nodo *nuevo = malloc(sizeof *nuevo);
    if (nuevo == NULL) {
        perror("malloc");
        exit(EXIT_FAILURE);
    }
    nuevo->valor = valor;
    nuevo->siguiente = cabeza;
    return nuevo;
}
// endregion

int main(void) {
    struct nodo *lista = NULL;
    for (int i = 1; i <= 3; i++) {
        lista = anadir(lista, i * 10);
    }

    // region: recorrer
    for (struct nodo *p = lista; p != NULL; p = p->siguiente) {
        printf("%d ", p->valor);
    }
    printf("\n");
    // endregion

    // region: liberar
    while (lista != NULL) {
        struct nodo *resto = lista->siguiente;
        free(lista);
        lista = resto;
    }
    // endregion
    return 0;
}
