#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *siguiente;
};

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

static void vaciar(struct nodo *cabeza) {
    while (cabeza != NULL) {
        struct nodo *siguiente = cabeza->siguiente;
        free(cabeza);
        cabeza = siguiente;
    }
}

int main(void) {
    struct nodo *lista = NULL;
    for (int i = 1; i <= 3; i++) lista = anadir(lista, i * 10);
    for (struct nodo *p = lista; p != NULL; p = p->siguiente) printf("%d ", p->valor);
    printf("\n");
    vaciar(lista);
    lista = NULL;
    return 0;
}
