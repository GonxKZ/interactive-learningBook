#include "giros.hpp"

Giros::Giros(const Lineas& de) : lineas{de} {
    for (int l = 0; l < lineas.cuantas(); ++l)
        for (int p = 0; p < lineas.palabras(l); ++p)
            giros.push_back({l, p});
}

int Giros::cuantos() const { return std::ssize(giros); }

int Giros::palabras(int giro) const {
    return lineas.palabras(giros[giro].linea);
}

std::string_view Giros::palabra(int giro, int i) const {
    auto [linea, desde] = giros[giro];
    return lineas.palabra(linea, (desde + i) % lineas.palabras(linea));
}
