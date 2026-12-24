// Ajustar las cajas de un árbol o hacer otro, cuando las cosas se mueven.
#include <print>

#include "construir.hpp"

// region: ajusta
// Los hijos van detrás de su padre, así que basta con ir de atrás adelante.
void ajusta(Arbol& a, const Escena& e) {
    for (std::size_t i = a.nodos.size(); i-- > 0;) {
        Nodo& n = a.nodos[i];
        n.caja = {};
        if (n.cuantas == 0) {
            n.caja.crece(a.nodos[i + 1].caja);
            n.caja.crece(a.nodos[n.otro].caja);
        }
        for (std::uint32_t k = 0; k < n.cuantas; ++k)
            n.caja.crece(caja_de(e[a.orden[n.otro + k]]));
    }
}
// endregion

int main() {
    std::println("{:<30}{:>10}{:>12}{:>14}", "", "fotograma", "ajustando", "de nuevo");
    for (const bool revientan : {false, true}) {
        Escena e;
        for (const Triangulo& t : claustro())
            if (e.size() < 200002 && t.a.y > 0.3F) e.push_back(t);  // un trozo de la rosca
        const Escena quieta = e;
        std::mt19937 azar{5};
        std::normal_distribution<float> n;
        std::vector<V> rumbo;
        for (std::size_t i = 0; i < e.size(); ++i) rumbo.push_back({n(azar), n(azar), n(azar)});
        const auto elige = [](Cosas c) { return por_cubetas(c, 16); };
        Arbol a = Constructor{cosas_de(e), elige, true}.a;
        for (const int f : {0, 5, 15, 30, 60}) {
            const float s = static_cast<float>(f) / 60;
            for (std::size_t i = 0; i < e.size(); ++i) {
                const auto mueve = [&](V p) {
                    if (revientan) return p + rumbo[i] * (0.5F * s);
                    const float g = 0.8F * s * p.y, c = std::cos(g), d = std::sin(g);  // se retuerce
                    return V{p.x * c - p.z * d, p.y, p.x * d + p.z * c};
                };
                e[i] = {mueve(quieta[i].a), mueve(quieta[i].b), mueve(quieta[i].c)};
            }
            ajusta(a, e);
            const Arbol nuevo = Constructor{cosas_de(e), elige, true}.a;
            const char* nombre = f > 0 ? "" : revientan ? "cada triángulo por su lado" : "toda la malla se retuerce";
            std::println("{:<30}{:>10}{:>12.1f}{:>14.1f}", nombre, f, a.coste(), nuevo.coste());
            std::fflush(stdout);
        }
    }
}
