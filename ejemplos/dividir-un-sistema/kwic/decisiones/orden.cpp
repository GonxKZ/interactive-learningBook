#include "orden.hpp"
#include <algorithm>
#include <numeric>

// region: antes
static bool antes(const Giros& g, int a, int b) {
    int n = std::min(g.palabras(a), g.palabras(b));
    for (int i = 0; i < n; ++i) {
        std::string_view x = g.palabra(a, i), y = g.palabra(b, i);
        if (x != y) return x < y;
    }
    return g.palabras(a) < g.palabras(b);
}
// endregion

Orden::Orden(const Giros& de) : cual(de.cuantos()) {
    std::iota(cual.begin(), cual.end(), 0);
    std::ranges::stable_sort(
        cual, [&](int a, int b) { return antes(de, a, b); });
}

int Orden::en(int sitio) { return cual[sitio]; }
