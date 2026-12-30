#include <cstdio>
#include <deque>

#include "dibujar.hpp"

static std::size_t cuantos(const Nodo& n) {
    std::size_t total = 1;
    for (const Nodo* h : corro(n.hijo)) total += cuantos(*h);
    return total;
}

static Nodo* el_de_mas_hijos(Nodo& n) {
    Nodo* mayor = n.hijo;
    if (mayor == nullptr) return nullptr;
    for (Nodo* h = n.hijo->siguiente; h != n.hijo; h = h->siguiente)
        if (h->orden > mayor->orden) mayor = h;
    return mayor;
}

// region: podar
// A cada nodo que no sea la raíz se le quita el hijo que tiene más nodos debajo, y ya no se le puede quitar otro.
static void podar(Fibonacci& f, Nodo& n) {
    if (n.padre != nullptr)
        if (Nodo* h = el_de_mas_hijos(n)) f.bajar_la_clave(*h, 0);
    if (n.hijo == nullptr) return;
    Nodo* h = n.hijo;
    do {
        podar(f, *h);
        h = h->siguiente;
    } while (h != n.hijo);
}
// endregion

int main() {
    std::printf("hijos de la raíz   nodos   después de podar\n");
    for (unsigned k = 0; k <= 12; ++k) {
        // Con 2^k + 1 nodos, sacar el menor deja un solo árbol cuya raíz tiene k hijos.
        std::deque<Nodo> nodos((std::size_t{1} << k) + 1);
        Fibonacci f;
        std::uint32_t clave = 1;
        for (Nodo& n : nodos) {
            n.clave = clave++;
            f.meter(n);
        }
        f.sacar();
        Nodo& raiz = nodos[1];
        const std::size_t antes = cuantos(raiz);
        podar(f, raiz);
        std::printf("%16u %7zu %18zu\n", raiz.orden, antes, cuantos(raiz));
    }
}
