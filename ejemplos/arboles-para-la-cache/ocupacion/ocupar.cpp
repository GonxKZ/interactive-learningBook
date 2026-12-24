#include <cstdio>
#include <numeric>
#include <random>

#include "arbol-b.hpp"

using Arbol = ArbolB<60>;

std::size_t paginas(const Arbol::Nodo& n) {
    std::size_t suma = 1;
    for (const auto& h : n.hijos) suma += paginas(*h);
    return suma;
}

void fila(const char* nombre, const std::vector<int>& claves) {
    Arbol arbol;
    for (int c : claves) arbol.insertar(c);
    const std::size_t p = paginas(*arbol.raiz);
    std::printf("%8zu  %-12s %7zu %8.1f %%   %d   %.2f\n", claves.size(), nombre, p,
                100.0 * double(claves.size()) / double(120 * p), arbol.altura(),
                double(arbol.escritos) / double(claves.size()));
}

int main() {
    std::mt19937 azar(1970);
    std::puts("  claves  llegan       páginas   llenas    pisos  escritas por inserción");
    for (int n : {5'000, 100'000, 1'000'000}) {
        std::vector<int> claves(std::size_t(n), 0);
        std::iota(claves.begin(), claves.end(), 0);
        fila("en orden", claves);
        std::ranges::shuffle(claves, azar);
        fila("revueltas", claves);
    }
}
