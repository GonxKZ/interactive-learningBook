#include <print>
#include <string_view>
#include "todas.hpp"

int main(int, char** argv) {
    const std::string_view cual = argv[1];
    // region: hondo
    // 1 + 1 + 1 + … con medio millón de signos, cada suma dentro de la otra.
    seguido::Arbol suma{{'n', 0, 1}};
    for (std::uint32_t signos = 0; signos < 500'000; ++signos) {
        const std::uint32_t izquierda = signos * 2;
        suma.push_back({'n', 0, 1});
        suma.push_back({'+', izquierda, 0});
    }
    // endregion
    std::vector<double> aparte;
    double vale = 0;
    if (cual == "array") vale = evalua(suma, {}, aparte);
    // Se sueltan sin destruirlos, que también es bajar por el árbol.
    if (cual == "objetos") vale = a_objetos(suma).release()->evalua({});
    if (cual == "variant") vale = evalua(*a_variante(suma).release(), {});
    std::println("{:<8} vale {}", cual, vale);
}
