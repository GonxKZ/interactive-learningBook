#include <print>
#include <unordered_set>

#include "caja.hpp"

struct Cuenta {
    long casillas = 0, apuntes = 0, pruebas = 0, repetidas = 0, solapadas = 0;
    long masLlena = 0, vacias = 0;
};

// region: rejilla
// Cada caja se apunta en todas las casillas que toca.
Cuenta conRejilla(const std::vector<Caja>& cajas, float lado) {
    const int n = static_cast<int>(200 / lado) + 1;
    std::vector<std::vector<int>> casillas(
        static_cast<std::size_t>(n) * static_cast<std::size_t>(n));
    Cuenta c{.casillas = static_cast<long>(casillas.size())};
    for (int i = 0; i < static_cast<int>(cajas.size()); ++i) {
        const Caja& k = cajas[static_cast<std::size_t>(i)];
        const auto cual = [&](float v) {
            return std::clamp(static_cast<int>(v / lado), 0, n - 1);
        };
        for (int z = cual(k.desde.z); z <= cual(k.hasta.z); ++z)
            for (int x = cual(k.desde.x); x <= cual(k.hasta.x); ++x) {
                casillas[static_cast<std::size_t>(z * n + x)].push_back(i);
                ++c.apuntes;
            }
    }
    // endregion
    std::unordered_set<long> vistas;
    for (const std::vector<int>& cosas : casillas) {
        c.vacias += cosas.empty();
        c.masLlena = std::max(c.masLlena, static_cast<long>(cosas.size()));
        for (std::size_t a = 0; a < cosas.size(); ++a)
            for (std::size_t b = a + 1; b < cosas.size(); ++b) {
                ++c.pruebas;
                const long i = std::min(cosas[a], cosas[b]);
                const long j = std::max(cosas[a], cosas[b]);
                const bool toca = solapan(cajas[static_cast<std::size_t>(i)],
                                          cajas[static_cast<std::size_t>(j)]);
                if (vistas.insert(i * 1000000 + j).second)
                    c.solapadas += toca;
                else
                    ++c.repetidas;
            }
    }
    return c;
}

int main() {
    const std::vector<Caja> cajas = barrio(9000, 1);
    std::println("{:>6} {:>9} {:>8} {:>8} {:>9} {:>9} {:>10}", "lado", "casillas",
                 "vacías", "apuntes", "la mayor", "pruebas", "repetidas");
    long solapadas = 0;
    for (const float lado : {0.5f, 1.0f, 2.0f, 4.0f, 8.0f, 16.0f, 32.0f}) {
        const Cuenta c = conRejilla(cajas, lado);
        std::println("{:>4} m {:>9} {:>8} {:>8} {:>9} {:>9} {:>10}", lado,
                     c.casillas, c.vacias, c.apuntes, c.masLlena, c.pruebas,
                     c.repetidas);
        solapadas = c.solapadas;
    }
    std::println("parejas solapadas en todos los casos: {}", solapadas);
}
