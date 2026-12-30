// Mil expresiones escritas como texto, con sus variables y lo que valen aquí.
#include <print>
#include "todas.hpp"

int main() {
    std::mt19937 azar{1996};
    for (int caso = 0; caso < 1000; ++caso) {
        const auto arbol = al_azar(azar, 1 + static_cast<int>(azar() % 40));
        const double v[] = {azar() / 7.0, -0.5, azar() / -3.0};
        visitado::Escribe texto;
        a_visitado(arbol)->acepta(texto);
        const double vale = a_objetos(arbol)->evalua(v);
        // Con {:a} se escriben todos los bits.
        std::println("{:a};{:a};{:a};{:a};{}", v[0], v[1], v[2], vale,
                     texto.texto);
    }
}
