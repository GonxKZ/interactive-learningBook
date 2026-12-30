#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>

#include "arbol-b.hpp"

constexpr std::size_t K = 2;
using Arbol = ArbolB<K>;

// region: reglas
// Mira que se cumplan las reglas en todo lo que cuelga de un nodo, y devuelve su altura.
int comprobar(const Arbol::Nodo& n, bool raiz, std::vector<int>& en_orden) {
    const std::size_t claves = n.claves.size();
    bool bien = claves <= 2 * K && (raiz || claves >= K) && (n.hoja() || n.hijos.size() == claves + 1);
    int altura = 0;
    for (std::size_t i = 0; i <= claves; ++i) {
        if (!n.hoja()) {
            const int h = comprobar(*n.hijos[i], false, en_orden);
            bien = bien && (i == 0 || h == altura);
            altura = h;
        }
        if (i < claves) en_orden.push_back(n.claves[i]);
    }
    if (!bien) {
        std::puts("una regla rota");
        std::exit(1);
    }
    return altura + 1;
}
// endregion

int main() {
    std::mt19937 azar(1970);
    Arbol arbol;
    std::set<int> bueno;
    int mas_alto = 0;
    for (int i = 0; i < 40'000; ++i) {
        const int clave = int(azar() % 700);
        // Dos mil operaciones en las que casi todo entra y dos mil en las que casi todo sale.
        if ((azar() % 10 < 7) == (i / 2000 % 2 == 0)) {
            arbol.insertar(clave);
            bueno.insert(clave);
        } else {
            arbol.quitar(clave);
            bueno.erase(clave);
        }
        std::vector<int> en_orden;
        mas_alto = std::max(mas_alto, comprobar(*arbol.raiz, true, en_orden));
        if (!std::ranges::equal(en_orden, bueno)) {
            std::puts("no sale lo mismo que en std::set");
            return 1;
        }
    }
    std::printf("40000 operaciones, siempre lo mismo que std::set y las reglas en pie\n");
    std::printf("quedan %zu claves, y ha llegado a tener %d pisos\n", bueno.size(), mas_alto);
}
