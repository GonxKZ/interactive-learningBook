#include <cstdio>
#include <deque>
#include <random>
#include <set>

#include "dibujar.hpp"

// Mira un árbol entero. Devuelve cuántos nodos tiene, o cero si algo está mal.
static std::size_t revisar(const Nodo& n) {
    std::size_t total = 1, hijos = 0;
    for (const Nodo* h : corro(n.hijo)) {
        const std::size_t suyos = revisar(*h);
        if (suyos == 0 || h->padre != &n || h->clave < n.clave) return 0;
        total += suyos;
        ++hijos;
    }
    // Un nodo con k hijos tiene debajo al menos los que dice la sucesión de Fibonacci.
    std::size_t minimo = 1, siguiente = 2;
    for (std::size_t k = 0; k < hijos; ++k) minimo = std::exchange(siguiente, minimo + siguiente);
    return hijos == n.orden && total >= minimo ? total : 0;
}

int main() {
    std::mt19937 azar(1987);
    std::deque<Nodo> nodos(3000);
    std::vector<Nodo*> fuera, dentro;
    for (Nodo& n : nodos) fuera.push_back(&n);
    std::multiset<std::uint32_t> cierto;
    Fibonacci f;
    for (int i = 0; i < 200'000; ++i) {
        const unsigned que = unsigned(azar() % 8);
        if (que < 3 && !fuera.empty()) {
            Nodo& n = *fuera.back();
            fuera.pop_back();
            n.dato = std::uint32_t(dentro.size());
            dentro.push_back(&n);
            cierto.insert(n.clave = std::uint32_t(azar() % 1'000'000));
            f.meter(n);
        } else if (que < 5 && !f.vacio()) {
            Nodo& n = f.sacar();
            if (n.clave != *cierto.begin()) return std::puts("MAL: no ha salido el menor"), 1;
            cierto.erase(cierto.begin());
            dentro[n.dato] = dentro.back();
            dentro[n.dato]->dato = n.dato;
            dentro.pop_back();
            fuera.push_back(&n);
        } else if (!dentro.empty()) {
            Nodo& n = *dentro[azar() % dentro.size()];
            cierto.erase(cierto.find(n.clave));
            const std::uint32_t nueva = n.clave - std::uint32_t(azar() % (n.clave + 1));
            cierto.insert(nueva);
            f.bajar_la_clave(n, nueva);
        }
        if (i % 100 == 0) {
            std::size_t total = 0;
            for (const Nodo* n : corro(f.menor())) total += revisar(*n);
            if (total != cierto.size()) return std::puts("MAL: un árbol no cumple"), 1;
        }
    }
    std::printf("doscientas mil operaciones, con %ld uniones y %ld cortes, y siempre ha salido el menor\n", f.uniones, f.cortes);
}
