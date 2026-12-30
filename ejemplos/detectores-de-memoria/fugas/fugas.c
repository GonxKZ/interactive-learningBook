#include <stdlib.h>

struct nodo {
    struct nodo *siguiente;
    char texto[56];
};

struct nodo *global;

struct nodo *nuevo(struct nodo *siguiente) {
    struct nodo *n = malloc(sizeof *n);
    n->siguiente = siguiente;
    return n;
}

int main() {
    global = nuevo(nullptr);

    struct nodo *lista = nuevo(nuevo(nullptr));
    lista = nullptr;

    static char *medio;
    medio = nuevo(nullptr)->texto;
}
