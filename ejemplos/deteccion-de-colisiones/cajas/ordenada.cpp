#include <print>

#include "arbol.hpp"

int main() {
    // region: fila
    // Mil farolas en fila, una cada dos metros.
    std::vector<Caja> farolas;
    for (int i = 0; i < 1000; ++i) {
        const float x = 2.0f * static_cast<float>(i);
        farolas.push_back({{x, 0, 0}, {x + 1, 1, 1}});
    }
    // endregion
    std::println("{:<22} {:>9} {:>9} {:>16}", "1000 farolas", "m2 dentro",
                 "altura", "mirados al meter");
    std::vector<Caja> revueltas = farolas;
    std::mt19937 azar{4};
    for (std::size_t i = revueltas.size() - 1; i > 0; --i)
        std::swap(revueltas[i], revueltas[azar() % (i + 1)]);
    for (const bool enOrden : {false, true})
        for (const bool rotar : {false, true}) {
            const std::vector<Caja>& cajas = enOrden ? farolas : revueltas;
            Arbol a;
            for (std::size_t i = 0; i < cajas.size(); ++i)
                a.insertar(static_cast<int>(i), cajas[i], rotar);
            std::println("{:<12} {:<9} {:>9.0f} {:>9} {:>16}",
                         enOrden ? "en orden" : "revueltas",
                         rotar ? "con giros" : "sin giros", a.coste(), a.altura(),
                         a.miradosAlInsertar);
        }
}
