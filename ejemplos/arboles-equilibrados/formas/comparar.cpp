#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

#include "arboles.hpp"

template <class Arbol>
void probar(const char* nombre, Arbol arbol, const std::vector<Clave>& claves) {
    for (Clave k : claves) arbol.insertar(k);
    const Forma f = medir(arbol.raiz);
    std::printf("%-11s %7zu %9.2f", nombre, f.altura, f.media);
    if constexpr (requires { arbol.giros; }) std::printf(" %11.2f", double(arbol.giros) / double(claves.size()));
    std::puts("");
}

void todos(const std::vector<Clave>& claves, bool con_el_simple) {
    std::puts("            altura     media   giros por inserción");
    if (con_el_simple) probar("simple", Simple{}, claves);
    probar("AVL", Avl{}, claves);
    probar("rojinegro", Rojinegro{}, claves);
    probar("LLRB", Llrb{}, claves);
    probar("treap", Treap{}, claves);
}

int main() {
    const std::size_t n = 1'000'000;
    std::printf("un millón de claves, log2 = %.1f\n", std::log2(double(n)));
    std::vector<Clave> claves(n);
    std::mt19937_64 azar(2026);
    for (Clave& k : claves) k = azar();
    std::puts("\nen un orden cualquiera");
    todos(claves, true);
    for (std::size_t i = 0; i < n; ++i) claves[i] = i;
    std::puts("\nde menor a mayor");
    todos(claves, false);
}
