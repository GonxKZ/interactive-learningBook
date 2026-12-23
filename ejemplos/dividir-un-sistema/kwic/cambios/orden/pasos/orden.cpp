#include <algorithm>
#include "comun.hpp"

// region: antes
static bool antes(const Texto& t, Giro a, Giro b) {
    int de_a = t.lineas[a.linea], n_a = t.lineas[a.linea + 1] - de_a;
    int de_b = t.lineas[b.linea], n_b = t.lineas[b.linea + 1] - de_b;
    for (int i = 0; i < std::min(n_a, n_b); ++i) {
        int p = de_a + (a.palabra - de_a + i) % n_a;
        int q = de_b + (b.palabra - de_b + i) % n_b;
        std::string_view x{t.letras.data() + t.palabras[p],
                           t.letras.data() + t.palabras[p + 1]};
        std::string_view y{t.letras.data() + t.palabras[q],
                           t.letras.data() + t.palabras[q + 1]};
        if (x != y) return x < y;
    }
    return n_a < n_b;
}
// endregion

void preparar(const Texto& t, std::vector<Giro>& giros) {
    std::ranges::make_heap(
        giros, [&](Giro a, Giro b) { return antes(t, b, a); });
}

Giro sacar(const Texto& t, std::vector<Giro>& giros) {
    std::ranges::pop_heap(
        giros, [&](Giro a, Giro b) { return antes(t, b, a); });
    Giro g = giros.back();
    giros.pop_back();
    return g;
}
