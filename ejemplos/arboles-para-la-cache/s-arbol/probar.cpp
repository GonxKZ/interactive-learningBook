#include <algorithm>
#include <cstdio>
#include <random>
#include <vector>

#include "s-arbol.hpp"

int main() {
    std::mt19937 azar(17);
    for (int vez = 0; vez < 1'000; ++vez) {
        std::vector<int> v(1 + azar() % 5'000);
        for (int& c : v) c = int(azar() % 20'000);
        std::ranges::sort(v);
        const SArbol arbol(v);
        for (int i = 0; i < 2'000; ++i) {
            const int x = int(azar() % 20'100);
            const auto debe = std::ranges::lower_bound(v, x);
            if (arbol.buscar(x) != (debe == v.end() ? INT_MAX : *debe)) {
                std::puts("MAL");
                return 1;
            }
        }
    }
    std::puts("1000 arrays al azar, dos millones de búsquedas, y siempre lo mismo que lower_bound");
    std::puts("\n     claves   pisos de dos en dos   pisos de diecisiete en diecisiete");
    for (std::size_t n : {15zu, 1'000zu, 1'000'000zu, 100'000'000zu}) {
        int s = 0;
        for (std::size_t nodo = 0; nodo * SArbol::B < n; nodo = SArbol::hijo(nodo, 0)) ++s;
        std::printf("%11zu %15d %29d\n", n, int(std::bit_width(n)), s);
    }
}
