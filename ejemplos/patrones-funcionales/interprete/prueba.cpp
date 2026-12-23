#include <algorithm>
#include <map>
#include <print>

#include "contar.hpp"
#include "interpreta.hpp"
#include "monadas.hpp"

template <class M>
long pide(const Lado& e) {
    const long antes = peticiones;
    (void)interpreta<M>(*e);
    return peticiones - antes;
}

int main() {
    // region: usa
    // (1 + 2) * (3 + 4), 1 / (2 * 0) y dado + dado
    const Lado cuenta = op('*', op('+', n(1), n(2)), op('+', n(3), n(4)));
    const Lado mala = op('/', n(1), op('*', n(2), n(0)));
    const Lado dados = op('+', v("dado"), v("dado"));

    std::println("sin nada: {}", interpreta<Nada>(*cuenta));
    std::println("con errores: {} y «{}»", *interpreta<ConErrores>(*cuenta),
                 interpreta<ConErrores>(*mala).error());
    const auto [sale, operaciones] = interpreta<ConCuenta>(*cuenta)(0);
    std::println("con cuenta: {}, en {} operaciones", sale, operaciones);
    const auto todos = interpreta<ConVarios>(*dados);
    std::println("con varios: {} resultados, {} veces el 7", todos.size(),
                 std::ranges::count(todos, 7));
    // endregion

    std::println("");
    std::println("{:<14}{:>9}{:>12}", "", "cálculo", "peticiones");
    std::println("{:<14}{:>9}{:>12}", "sin nada", sizeof(Nada::Calculo), pide<Nada>(cuenta));
    std::println("{:<14}{:>9}{:>12}", "con errores", sizeof(ConErrores::Calculo), pide<ConErrores>(cuenta));
    std::println("{:<14}{:>9}{:>12}", "con cuenta", sizeof(ConCuenta::Calculo), pide<ConCuenta>(cuenta));
    std::println("{:<14}{:>9}{:>12}", "con varios", sizeof(ConVarios::Calculo), pide<ConVarios>(cuenta));
}
