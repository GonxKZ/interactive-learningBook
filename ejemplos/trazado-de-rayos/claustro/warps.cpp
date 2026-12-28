// Lo que harían 32 rayos que van siempre juntos.
#include <print>

#include "arbol.hpp"

// Lo que hace un rayo, en orden: 0, mirar una caja; 1, probar un triángulo.
std::vector<std::uint8_t> diario(const Arbol& a, const Escena& e, Rayo r) {
    std::vector<std::uint8_t> hace;
    const Listo l{r};
    std::vector<std::uint32_t> pendientes{0};
    while (!pendientes.empty()) {
        const std::uint32_t i = pendientes.back();
        const Nodo& nodo = a.nodos[i];
        pendientes.pop_back();
        hace.push_back(0);
        if (!toca(nodo.caja, r, l)) continue;
        if (nodo.cuantas == 0) {
            const bool al_reves = l.atras[nodo.eje];
            pendientes.push_back(al_reves ? i + 1 : nodo.otro);
            pendientes.push_back(al_reves ? nodo.otro : i + 1);
            continue;
        }
        for (std::uint32_t k = 0; k < nodo.cuantas; ++k) {
            hace.push_back(1);
            r.hasta = std::min(r.hasta, cruza(r, e[a.orden[nodo.otro + k]]));
        }
    }
    return hace;
}

struct Gasto {
    std::array<long, 2> pasos{}, utiles{};  // de caja y de triángulo
    long total() const { return pasos[0] + pasos[1]; }
};
using Warp = std::span<const std::vector<std::uint8_t>>;
inline bool toca(const std::vector<std::uint8_t>& suyo, std::size_t por, int que) { return por < suyo.size() && suyo[por] == que; }

// Cada rayo sigue mientras le toque lo mismo, y los demás esperan.
Gasto mientras_mientras(Warp w) {
    Gasto g;
    std::vector<std::size_t> por(w.size(), 0);
    for (bool queda = true; queda;) {
        queda = false;
        for (const int que : {0, 1}) {
            long mas = 0;
            for (std::size_t i = 0; i < w.size(); ++i) {
                long suyos = 0;
                while (toca(w[i], por[i], que)) ++por[i], ++suyos;
                mas = std::max(mas, suyos), g.utiles[que] += suyos;
                queda = queda || por[i] < w[i].size();
            }
            g.pasos[que] += mas;
        }
    }
    return g;
}
// Cada vuelta, una caja quien la tenga pendiente y un triángulo quien pueda.
Gasto si_si(Warp w) {
    Gasto g;
    std::vector<std::size_t> por(w.size(), 0);
    for (bool queda = true; queda;) {
        queda = false;
        for (const int que : {0, 1}) {
            long hacen = 0;
            for (std::size_t i = 0; i < w.size(); ++i) {
                if (toca(w[i], por[i], que)) ++por[i], ++hacen;
                queda = queda || por[i] < w[i].size();
            }
            g.utiles[que] += hacen, g.pasos[que] += hacen > 0 ? 1 : 0;
        }
    }
    return g;
}

int main() {
    const Escena e = claustro();
    const Arbol a = abre_arbol("cortados.arbol");
    const Rayos r = rayos(a, e);
    std::println("{:<10}{:<16}{:>14}{:>18}{:>14}{:>12}", "", "", "de 32, cajas", "de 32, triángulos", "pasos medios", "el peor");
    for (const auto& [nombre, grupo] : {std::pair{"cámara", &r.camara}, std::pair{"rebote", &r.rebote}}) {
        std::vector<std::vector<std::uint8_t>> diarios;
        for (const Rayo& x : *grupo) diarios.push_back(diario(a, e, x));
        for (const auto& [como, bucle] : {std::pair{"while-while", mientras_mientras}, std::pair{"if-if", si_si}}) {
            Gasto suma;
            long peor = 0, warps = 0;
            for (std::size_t i = 0; i + 32 <= diarios.size(); i += 32, ++warps) {
                const Gasto g = bucle(Warp{diarios}.subspan(i, 32));
                for (const int q : {0, 1}) suma.pasos[q] += g.pasos[q], suma.utiles[q] += g.utiles[q];
                peor = std::max(peor, g.total());
            }
            const auto tanto = [&](int q) { return static_cast<double>(suma.utiles[q]) / static_cast<double>(suma.pasos[q]); };
            std::println("{:<10}{:<16}{:>14.1f}{:>18.1f}{:>14}{:>12}", nombre, como, tanto(0), tanto(1), suma.total() / warps, peor);
        }
    }
}
