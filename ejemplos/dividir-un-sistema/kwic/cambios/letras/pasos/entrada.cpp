#include <algorithm>
#include <sstream>
#include "comun.hpp"

void leer(std::istream& de, Texto& t) {
    std::string linea, palabra;
    while (std::getline(de, linea, '\n')) {
        t.lineas.push_back(t.palabras.size());
        for (std::istringstream trozos{linea}; trozos >> palabra;) {
            auto esta = std::ranges::find(t.distintas, palabra);
            t.palabras.push_back(esta - t.distintas.begin());
            if (esta == t.distintas.end()) t.distintas.push_back(palabra);
        }
    }
    t.lineas.push_back(t.palabras.size());  // donde acaba la última
}
