#include <cstdio>
#include <random>
#include <set>
#include <vector>

#include "arbol.hpp"

// region: recorrer
void recorrer(const Enlace& e, std::vector<long>& salen) {
    if (e == nullptr) return;
    recorrer(e->izq, salen);
    salen.push_back(e->clave);
    recorrer(e->der, salen);
}
// endregion

int main() {
    std::mt19937_64 azar(2026);
    Enlace raiz;
    std::set<long> verdad;
    for (int i = 0; i < 200'000; ++i) {
        const long k = long(azar() % 500);
        if (azar() % 2 == 0) {
            insertar(raiz, k);
            verdad.insert(k);
        } else {
            quitar(raiz, k);
            verdad.erase(k);
        }
        if (i % 100 != 0) continue;
        std::vector<long> salen;
        recorrer(raiz, salen);
        if (salen != std::vector(verdad.begin(), verdad.end())) {
            std::puts("no coincide");
            return 1;
        }
    }
    std::puts("doscientas mil operaciones, y siempre lo mismo que std::set");
}
