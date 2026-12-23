#include "entrada.hpp"
#include <sstream>

void leer(std::istream& de, Lineas& lineas) {
    std::string linea, palabra;
    while (std::getline(de, linea, '\n')) {
        lineas.empezar_linea();
        for (std::istringstream trozos{linea}; trozos >> palabra;)
            lineas.poner(palabra);
    }
}
