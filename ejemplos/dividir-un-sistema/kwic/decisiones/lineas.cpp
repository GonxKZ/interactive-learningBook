#include "lineas.hpp"

void Lineas::empezar_linea() { primeras.push_back(principios.size()); }

void Lineas::poner(std::string_view palabra) {
    principios.push_back(letras.size());
    letras += palabra;
}

int Lineas::cuantas() const { return std::ssize(primeras); }

int Lineas::palabras(int linea) const {
    bool ultima = linea + 1 == cuantas();
    int fin = ultima ? principios.size() : primeras[linea + 1];
    return fin - primeras[linea];
}

// region: palabra
std::string_view Lineas::palabra(int linea, int i) const {
    int p = primeras[linea] + i;
    bool ultima = p + 1 == std::ssize(principios);
    int fin = ultima ? letras.size() : principios[p + 1];
    return {letras.data() + principios[p], letras.data() + fin};
}
// endregion
