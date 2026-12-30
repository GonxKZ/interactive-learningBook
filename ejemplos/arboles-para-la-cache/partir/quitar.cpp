#include <iomanip>
#include <iostream>

#include "arbol-b.hpp"
#include "dibujar.hpp"

int main() {
    ArbolB<2> arbol;
    for (int clave : {30, 70, 10, 50, 20, 80, 60, 40, 90, 15, 25, 35, 55, 65, 75, 45, 5}) arbol.insertar(clave);
    std::cout << "    ";
    dibujar(arbol);
    for (int clave : {90, 80, 50, 5, 25, 10}) {
        arbol.quitar(clave);
        std::cout << std::setw(2) << clave << "  ";
        dibujar(arbol);
    }
}
