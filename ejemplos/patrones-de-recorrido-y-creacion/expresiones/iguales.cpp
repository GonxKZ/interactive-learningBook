#include <bit>
#include <print>
#include "todas.hpp"

std::uint64_t bits(double d) { return std::bit_cast<std::uint64_t>(d); }

int main() {
    std::mt19937 azar{2014};
    std::vector<double> aparte;
    std::size_t nodos = 0;
    // region: propiedad
    for (int caso = 0; caso < 10'000; ++caso) {
        const auto arbol = al_azar(azar, 1 + static_cast<int>(azar() % 40));
        const double v[] = {azar() / 7.0, -0.5, azar() / -3.0};

        const auto bien = bits(a_objetos(arbol)->evalua(v));
        visitado::Evalua visitante{v};
        a_visitado(arbol)->acepta(visitante);
        if (bits(visitante.valor) != bien ||
            bits(evalua(*a_variante(arbol), v)) != bien ||
            bits(evalua(arbol, v, aparte)) != bien ||
            bits(ordenes::ejecuta(a_ordenes(arbol), v, aparte)) != bien) {
            std::println("NO COINCIDEN en el caso {}", caso);
            return 1;
        }
        nodos += arbol.size();
    }
    // endregion
    std::println("10000 expresiones, {} nodos, cinco resultados iguales bit a bit",
                 nodos);
    std::mt19937 otro{5};
    visitado::Escribe texto;
    a_visitado(al_azar(otro, 6))->acepta(texto);
    std::println("una de ellas: {}", texto.texto);
}
