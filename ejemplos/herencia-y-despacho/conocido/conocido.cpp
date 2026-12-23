#include "nodos.hpp"

double de_un_nodo(const Nodo& nodo) { return nodo.valor(); }
double de_una_abierta(const Abierta& nodo) { return nodo.valor(); }
double de_una_cerrada(const Cerrada& nodo) { return nodo.valor(); }

double de_una_local() {
    Abierta aqui;
    return aqui.valor();
}
