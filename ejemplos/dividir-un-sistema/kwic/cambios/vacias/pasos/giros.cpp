#include <algorithm>
#include <array>
#include "comun.hpp"

static bool vacia(std::string_view palabra) {
    static constexpr std::array<std::string_view, 5> vacias{
        "del", "el", "en", "la", "un"};
    return std::ranges::contains(vacias, palabra);
}

// region: girar
void girar(const Texto& t, std::vector<Giro>& giros) {
    for (int l = 0; l + 1 < std::ssize(t.lineas); ++l)
        for (int p = t.lineas[l]; p < t.lineas[l + 1]; ++p) {
            std::string_view x{t.letras.data() + t.palabras[p],
                               t.letras.data() + t.palabras[p + 1]};
            if (!vacia(x)) giros.push_back({l, p});
        }
}
// endregion
