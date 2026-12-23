#include <cstdio>

struct Nodo {
    int clave;
    Nodo* izq = nullptr;
    Nodo* der = nullptr;
};

// region: recorrer
void recorrer(const Nodo* n) {
    if (n == nullptr) return;
    recorrer(n->izq);
    std::printf(" %d", n->clave);
    recorrer(n->der);
}
// endregion

int main() {
    // region: rotar
    Nodo uno{1}, tres{3}, cinco{5};
    Nodo cuatro{4, &tres, &cinco};
    Nodo dos{2, &uno, &cuatro};
    Nodo* raiz = &dos;

    Nodo* sube = raiz->der;
    raiz->der = sube->izq;
    sube->izq = raiz;
    raiz = sube;
    // endregion

#ifndef PASO_A_PASO
    std::printf("arriba está el %d, y en orden salen", raiz->clave);
    recorrer(raiz);
    std::puts("");
#endif
}
