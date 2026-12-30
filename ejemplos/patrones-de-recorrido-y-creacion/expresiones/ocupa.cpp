#include "contar.hpp"

#include <print>
#include "todas.hpp"

template <class F>
auto anota(const char* nombre, F crear) {
    peticiones = 0, bytes_pedidos = 0;
    auto arbol = crear();
    std::println("{:<16}{:>12}{:>14}", nombre, bytes_pedidos, peticiones);
    return arbol;
}

int main() {
    std::println("(1 + 2) * (3 - 4)  bytes    peticiones");
    // region: objetos
    const auto objetos = anota("con objetos", [] {
        const auto n = [](double x) { return std::make_unique<Numero>(x); };
        return std::make_unique<Binaria>(
            '*', std::make_unique<Binaria>('+', n(1), n(2)),
            std::make_unique<Binaria>('-', n(3), n(4)));
    });
    // endregion
    const auto variante = anota("con variant", [] {
        using variante::Nodo, variante::Binaria;
        const auto n = [](double x) {
            return std::make_unique<Nodo>(variante::Numero{x});
        };
        auto a = std::make_unique<Nodo>(Binaria{'+', n(1), n(2)});
        auto b = std::make_unique<Nodo>(Binaria{'-', n(3), n(4)});
        return std::make_unique<Nodo>(Binaria{'*', std::move(a), std::move(b)});
    });
    const auto seguido = anota("en un array", [] {
        // region: seguido
        return seguido::Arbol{{'n', 0, 1}, {'n', 0, 2}, {'+', 0, 0},
                              {'n', 0, 3}, {'n', 0, 4}, {'-', 3, 0},
                              {'*', 2, 0}};
        // endregion
    });
    const auto codigo = a_ordenes(seguido);
    std::println("{:<17}{:>11}{:>14}", "como órdenes", codigo.size(), 1);
    std::vector<double> aparte;
    std::println("valen {}, {}, {} y {}", objetos->evalua({}),
                 evalua(*variante, {}), evalua(seguido, {}, aparte),
                 ordenes::ejecuta(codigo, {}, aparte));
    std::println("un número ocupa {} con objetos, {} con variant y {} en el "
                 "array",
                 sizeof(Numero), sizeof(variante::Nodo),
                 sizeof(seguido::Nodo));
    std::println("una operación,  {}, {} y {}", sizeof(Binaria),
                 sizeof(variante::Nodo), sizeof(seguido::Nodo));
}
