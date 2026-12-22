#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *siguiente;
};

static struct nodo *poner_delante(struct nodo *cabeza, int valor) {
    struct nodo *nuevo = malloc(sizeof *nuevo);
    if (nuevo == NULL) exit(EXIT_FAILURE);
    nuevo->valor = valor;
    nuevo->siguiente = cabeza;
    return nuevo;
}

int main(void) {
    struct nodo *lista = NULL;
    for (int i = 1; i <= 3; i++) {
        lista = poner_delante(lista, 10 * i);
    }
    for (struct nodo *p = lista; p != NULL; p = p->siguiente) {
        printf("%d\n", p->valor);
    }
    while (lista != NULL) {
        struct nodo *siguiente = lista->siguiente;
        free(lista);
        lista = siguiente;
    }
}
