#include <algorithm>
#include <cstdio>
#include <random>

#include "arbol-csb.hpp"
#include "arbol-mas.hpp"

int main() {
    using Mas = ArbolMas<64>;
    std::puts("un nodo interior de 64 bytes, con claves de 4 y punteros de 8");
    std::printf("  B+    %2d claves y %2d punteros\n", Mas::DENTRO, Mas::DENTRO + 1);
    std::printf("  CSB+  %2zu claves y %2d puntero\n\n", std::size(ArbolCsb::Nodo{}.claves), 1);

    std::mt19937 azar(2000);
    std::vector<int> claves(1'000'000);
    for (int& c : claves) c = int(azar() >> 1);
    Mas mas;
    for (int c : claves) mas.insertar(c);
    std::ranges::sort(claves);
    claves.erase(std::ranges::unique(claves).begin(), claves.end());
    const ArbolCsb csb(claves, 9);  // siete partes de cada diez, como quedan los nodos del otro
    std::printf("con un millón de claves, %d pisos el B+ y %d el CSB+\n", mas.pisos(), csb.pisos());

    for (int i = 0; i < 1'000'000; ++i) {
        const int x = int(azar() >> 1);
        const auto debe = std::ranges::lower_bound(claves, x);
        const int* a = mas.buscar(x);
        const int* b = csb.buscar(x);
        const bool nada = debe == claves.end();
        if (nada ? a || b : !a || !b || *a != *debe || *b != *debe) {
            std::puts("MAL");
            return 1;
        }
    }
    std::puts("un millón de búsquedas, y los dos dan lo mismo que lower_bound");
}
