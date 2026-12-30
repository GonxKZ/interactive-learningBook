#include <iostream>
#include "entrada.hpp"
#include "salida.hpp"

int main() {
    Lineas lineas;
    leer(std::cin, lineas);
    Giros giros{lineas};
    Orden orden{giros};
    escribir(giros, orden);
}
