#include <cstdio>
#include <cstdlib>
#include <format>
#include <print>

#include "dirigida.hpp"

int main(int argc, char** argv) {
    Dirigida d{argc > 1 ? std::atoi(argv[1]) : 50, 640, 360};
    std::println("{:<30}{:>9}{:>10}{:>7}", std::format("{} objetos", d.objetos()), "grupos", "órdenes", "bytes");
    const auto fila = [&](const char* que, bool piramide, bool por_grupos) {
        d.con_piramide = piramide, d.por_grupos = por_grupos;
        d.mira(en_la_calle());  // para que haya un ayer
        const Fotograma f = d.mira(en_la_calle());
        std::println("{:<30}{:>9}{:>10}{:>7}", que, f.de_ayer + f.nuevos, f.ordenes, f.bytes);
        std::fflush(stdout);
    };
    fila("lo que cae en la pantalla", false, false);
    fila("y no está tapado", true, false);
    fila("grupo a grupo", true, true);
}
