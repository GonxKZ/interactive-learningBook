// El mismo grafo cuando no cabe entero en la memoria.
#include <print>

#include "grafo.hpp"

int main() {
    const Grafo g{Rosquilla{}};
    // Se carga por familias: los grupos que se simplificaron juntos.
    const auto familias = g.familias.size();
    std::vector<std::size_t> bytes(familias, 0);
    for (std::size_t f = 0; f < familias; ++f)
        for (const int x : g.familias[f]) {
            std::set<int> suyos;
            for (const Triangulo& t : g.grupos[x].triangulos) suyos.insert(t.begin(), t.end());
            bytes[f] += 12 * suyos.size() + 3 * g.grupos[x].triangulos.size();
        }
    std::size_t todo = 0;
    for (const std::size_t b : bytes) todo += b;
    constexpr std::size_t PRESUPUESTO = 256 * 1024, POR_FOTOGRAMA = 32 * 1024;
    std::println("el grafo ocupa {} KiB y se le dejan {}", todo / 1024, PRESUPUESTO / 1024);

    std::vector<bool> esta(familias, false);
    std::println("fotograma   distancia   triángulos     KiB   faltan   rotas");
    for (int n = 0; n <= 24; ++n) {
        const double lejos = n < 8 ? 200 - 25.0 * n : 1.5;  // se acerca y se para
        const Ojo ojo{{1.35 + lejos, 0.1, 0}};
        // region: carga
        // Lo que se notaría si esa familia no estuviera. Un padre se nota
        // siempre más que sus hijos, y por eso entra antes.
        const auto urgencia = [&](std::size_t f) {
            return se_nota(g.grupos[g.familias[f][0]].del_padre, ojo);
        };
        std::vector<std::size_t> orden;
        for (std::size_t f = 0; f < familias; ++f)
            if (urgencia(f) > 1) orden.push_back(f);
        std::ranges::stable_sort(orden, std::greater{}, [&](std::size_t f) {
            return std::pair{urgencia(f), f};
        });
        // endregion
        std::vector<bool> quedan(familias, false);
        std::size_t hay = 0, traidos = 0, faltan = 0;
        for (const std::size_t f : orden) {
            const bool nueva = !esta[f];
            if (faltan > 0 || hay + bytes[f] > PRESUPUESTO || (nueva && traidos + bytes[f] > POR_FOTOGRAMA)) {
                ++faltan;
                continue;
            }
            quedan[f] = true, hay += bytes[f];
            if (nueva) traidos += bytes[f];
        }
        esta = quedan;
        // region: con_lo_que_hay
        Trozo t;
        for (const Grupo& x : g.grupos) {
            const bool raiz = x.hermanos < 0;  // esa no se suelta nunca
            if (!raiz && !esta[x.hermanos]) continue;
            const bool hay_mejor = x.hijos >= 0 && esta[x.hijos];
            if (raiz || se_nota(x.del_padre, ojo) > 1)
                if (se_nota(x.suya, ojo) <= 1 || !hay_mejor)
                    t.append_range(x.triangulos);
        }
        // endregion
        if (n % 4 == 0 || n == 9) std::println("{:>9}{:>12.1f}{:>13}{:>8}{:>9}{:>8}", n, lejos, t.size(), hay / 1024, faltan, rotas(t));
    }
}
