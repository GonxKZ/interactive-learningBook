#include <iostream>

#include "radix.hpp"

void dibujar(Enlace& e, const std::string& sangria) {
    if (const auto* hoja = std::get_if<std::unique_ptr<Hoja>>(&e)) {
        std::cout << "  " << (*hoja)->clave.c_str() << '\n';
        return;
    }
    constexpr const char* clases[]{"4", "16", "48", "256"};
    Nodo& n = *std::get<std::unique_ptr<Nodo>>(e);
    std::cout << "  (nodo de " << clases[n.hijos.index()] << ")";
    if (!n.salto.empty()) std::cout << " salta «" << n.salto << '»';
    std::cout << '\n';
    std::visit([&](auto& h) {
        h.cada_uno([&](std::uint8_t b, Enlace& hijo) {
            std::cout << sangria << (b ? std::string(1, char(b)) : "·");
            dibujar(hijo, sangria + "   ");
        });
    }, n.hijos);
}

int main() {
    Enlace raiz;
    for (std::string palabra : {"hoja", "hojaldre", "hojarasca", "rama", "ramo", "ramillete", "tronco"}) {
        palabra.push_back('\0');  // así ninguna es el principio de otra
        insertar(raiz, palabra);
    }
    dibujar(raiz, "");
}
