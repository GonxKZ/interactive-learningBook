#include "lineas.hpp"

void Lineas::empezar_linea() { primeras.push_back(primeras.back()); }

void Lineas::poner(std::string_view palabra) {
    letras += palabra;
    principios.push_back(letras.size());
    ++primeras.back();
}

int Lineas::cuantas() const { return std::ssize(primeras) - 1; }

// region: palabra
int Lineas::palabras(int linea) const {
    return primeras[linea + 1] - primeras[linea];
}

std::string_view Lineas::palabra(int linea, int i) const {
    int p = primeras[linea] + i;
    return {letras.data() + principios[p],
            letras.data() + principios[p + 1]};
}
// endregion
