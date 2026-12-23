#include "lineas.hpp"
#include <algorithm>

void Lineas::empezar_linea() { primeras.push_back(cuales.size()); }

void Lineas::poner(std::string_view palabra) {
    auto esta = std::ranges::find(distintas, palabra);
    cuales.push_back(esta - distintas.begin());
    if (esta == distintas.end()) distintas.emplace_back(palabra);
}

int Lineas::cuantas() const { return std::ssize(primeras); }

int Lineas::palabras(int linea) const {
    bool ultima = linea + 1 == cuantas();
    int fin = ultima ? cuales.size() : primeras[linea + 1];
    return fin - primeras[linea];
}

std::string_view Lineas::palabra(int linea, int i) const {
    return distintas[cuales[primeras[linea] + i]];
}
