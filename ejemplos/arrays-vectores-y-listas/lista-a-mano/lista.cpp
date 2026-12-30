#include <print>

// region: nodo
struct Nodo {
    long dato;
    Nodo* anterior = nullptr;
    Nodo* siguiente = nullptr;
};
// endregion

// region: enlazar
// Mete `nuevo` justo detrás de `sitio`.
void enlazar(Nodo* sitio, Nodo* nuevo) {
    nuevo->anterior = sitio;
    nuevo->siguiente = sitio->siguiente;
    sitio->siguiente->anterior = nuevo;
    sitio->siguiente = nuevo;
}

void desenlazar(Nodo* nodo) {
    nodo->anterior->siguiente = nodo->siguiente;
    nodo->siguiente->anterior = nodo->anterior;
}
// endregion

void escribir(const Nodo* centinela) {
    const Nodo* aqui = centinela->siguiente;
    for (; aqui != centinela; aqui = aqui->siguiente)
        std::print("{} ", aqui->dato);
    std::println("");
}

int main() {
    // region: vacia
    Nodo centinela{0, &centinela, &centinela};
    // endregion
    Nodo diez{10}, veinte{20}, treinta{30};
    enlazar(&centinela, &diez);
    enlazar(&diez, &treinta);
    enlazar(&diez, &veinte);
    escribir(&centinela);
    desenlazar(&diez);
    escribir(&centinela);
}
