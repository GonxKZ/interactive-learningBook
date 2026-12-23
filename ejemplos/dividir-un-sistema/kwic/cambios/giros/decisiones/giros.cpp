#include "giros.hpp"

Giros::Giros(const Lineas& lineas) {
    for (int l = 0; l < lineas.cuantas(); ++l)
        for (int p = 0; p < lineas.palabras(l); ++p) {
            Giro& giro = giros.emplace_back();
            int n = lineas.palabras(l);
            for (int i = 0; i < n; ++i)
                giro.push_back(lineas.palabra(l, (p + i) % n));
        }
}

int Giros::cuantos() const { return std::ssize(giros); }

int Giros::palabras(int giro) const {
    return giros[giro].size();
}

std::string_view Giros::palabra(int giro, int i) const {
    return giros[giro][i];
}
