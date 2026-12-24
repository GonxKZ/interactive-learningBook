#include "giros.hpp"
#include <algorithm>
#include <array>

static bool vacia(std::string_view palabra) {
    static constexpr std::array<std::string_view, 5> vacias{
        "del", "el", "en", "la", "un"};
    return std::ranges::contains(vacias, palabra);
}

// region: girar
Giros::Giros(const Lineas& de) : lineas{de} {
    for (int l = 0; l < lineas.cuantas(); ++l)
        for (int p = 0; p < lineas.palabras(l); ++p)
            if (!vacia(lineas.palabra(l, p))) giros.push_back({l, p});
}
// endregion

int Giros::cuantos() const { return std::ssize(giros); }

int Giros::palabras(int giro) const {
    return lineas.palabras(giros[giro].linea);
}

std::string_view Giros::palabra(int giro, int i) const {
    auto [linea, desde] = giros[giro];
    return lineas.palabra(linea, (desde + i) % lineas.palabras(linea));
}
