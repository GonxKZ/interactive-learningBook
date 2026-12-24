#include <optional>
#include <print>

#include "dibujo.h"
#include "equipo.h"

// region: piezas
// Un emisor recibe a quien quiere el resultado y devuelve la operación.
// La operación es una función: hasta que no se llama no hace nada.
auto justo(auto valor) {
    return [=](auto recibe) { return [=] { recibe(valor); }; };
}

auto luego(auto antes, auto f) {
    return [=](auto recibe) {
        return antes([=](auto... v) { recibe(f(v...)); });
    };
}

auto los_dos(Equipo<>& equipo, auto a, auto b) {
    return [=, &equipo](auto recibe) {
        return [=, &equipo] {
            long x = 0, y = 0;
            equipo.las_dos(a([&x](long v) { x = v; }),
                           b([&y](long v) { y = v; }));
            recibe(x, y);
        };
    };
}

long espera(auto emisor) {
    std::optional<long> resultado;
    auto operacion = emisor([&](long v) { resultado = v; });
    operacion();
    return *resultado;
}
// endregion

int main() {
    // region: usar
    Equipo<> equipo(8);
    std::atomic<int> filas{0};
    auto mitad = [&](int desde) {
        long suma = 0;
        for (int f = desde; f < desde + lado / 2; ++f, ++filas)
            suma += pinta(f, 0, lado);
        return suma;
    };
    auto trabajo =
        luego(los_dos(equipo, luego(justo(0), mitad),
                      luego(justo(lado / 2), mitad)),
              [](long arriba, long abajo) { return arriba + abajo; });
    std::println("descrito, y van {} filas", filas.load());
    const long total = espera(trabajo);
    std::println("{} vueltas, y van {} filas", total, filas.load());
    // endregion
}
