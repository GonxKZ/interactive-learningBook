#include <sstream>
#include "comun.hpp"

void leer(std::istream& de, Texto& t) {
    std::string linea, palabra;
    while (std::getline(de, linea, '\n')) {
        t.lineas.push_back(t.palabras.size());
        for (std::istringstream trozos{linea}; trozos >> palabra;) {
            t.palabras.push_back(t.letras.size());
            t.letras += palabra;
        }
    }
    t.lineas.push_back(t.palabras.size());  // donde acaba la última
    t.palabras.push_back(t.letras.size());
}
