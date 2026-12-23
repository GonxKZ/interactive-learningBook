#include "nodo.h"

double calcular(const struct nodo *nodo) {
    return nodo->tabla->valor(nodo);
}
