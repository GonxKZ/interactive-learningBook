#include <deque>

#include "dibujar.hpp"

int main(int argc, char**) {
    std::deque<Nodo> nodos;
    Fibonacci f;
    const auto meter = [&](std::uint32_t x) {
        Nodo& n = nodos.emplace_back();
        n.clave = x;
        f.meter(n);
    };
    const auto cual = [&](std::uint32_t x) -> Nodo& { return *std::ranges::find(nodos, x, &Nodo::clave); };

    for (const std::uint32_t x : {31, 18, 40, 7, 25, 12, 60, 3, 45, 22, 9, 50, 34, 28, 66, 15, 71}) meter(x);
    if (argc == 1) {
        ensenar("se meten 17", f);
        for (int i = 0; i < 3; ++i) {
            const long antes = f.uniones;
            const std::uint32_t x = f.sacar().clave;
            ensenar("sale el " + std::to_string(x) + ", " + std::to_string(f.uniones - antes), f);
        }
        return 0;
    }
    f.sacar();
    ensenar("al empezar", f);
    const std::pair<std::uint32_t, std::uint32_t> bajan[] = {{71, 5}, {28, 4}, {22, 3}};
    for (const auto& [de, a] : bajan) {
        const long antes = f.cortes;
        f.bajar_la_clave(cual(de), a);
        ensenar(std::to_string(de) + " baja a " + std::to_string(a) + ", " + std::to_string(f.cortes - antes), f);
    }
}
