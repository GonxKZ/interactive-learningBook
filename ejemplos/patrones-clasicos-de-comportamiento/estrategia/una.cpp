// Mezcla un millón de colores de una de las formas, o ninguno.
#include <memory>
#include <print>
#include <string_view>
#include <vector>
#include "formas.hpp"

int main(int, char** argv) {
    const std::string_view cual = argv[1];
    const std::size_t n = std::string_view{argv[2]} == "nada" ? 0 : 1'000'000;
    std::vector<Canal> fondo(1'000'000), tinta(1'000'000);
    for (std::size_t i = 0; i < fondo.size(); ++i) {
        fondo[i] = static_cast<Canal>(i * 7);
        tinta[i] = static_cast<Canal>(i * 13 + 5);
    }
    const auto multiplicar = [](Canal f, Canal t) -> Canal {
        return f * t / 255;
    };
    const Fondo f{fondo.data(), n};
    if (cual == "virtual") {
        const std::unique_ptr<Mezcla> m = std::make_unique<Multiplicar>();
        fila_virtual(f, tinta, *m);
    } else if (cual == "virtual-por-filas") {
        // Filas de mil, cada una con su llamada.
        const std::unique_ptr<MezclaDeFila> m =
            std::make_unique<MultiplicarFila>();
        for (std::size_t i = 0; i < n; i += 1000)
            m->fila(f.subspan(i, 1000), Tinta{tinta}.subspan(i, 1000));
    } else if (cual == "puntero") {
        fila_puntero(f, tinta, multiplicar);
    } else if (cual == "function") {
        fila_function(f, tinta, multiplicar);
    } else if (cual == "enum") {
        fila_enum(f, tinta, Modo::multiplicar);
    } else {
        fila(f, tinta, multiplicar);
    }
    unsigned long suma = 0;
    for (const Canal c : fondo) suma = suma * 31 + c;
    if (n > 0) std::println("{}", suma);
}
