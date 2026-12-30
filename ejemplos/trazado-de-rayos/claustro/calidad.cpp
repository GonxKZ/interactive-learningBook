#include <print>

#include "construir.hpp"

int main() {
    const Escena e = claustro();
    const std::vector<Cosa> cosas = cosas_de(e);
    std::vector<std::pair<const char*, Arbol>> arboles;
    const auto anade = [&](const char* nombre, const Elige& elige, bool con_area) {
        arboles.emplace_back(nombre, Constructor{cosas, elige, con_area}.a);
    };
    anade("por el medio", por_el_medio, false);
    anade("los mismos a cada lado", por_igual, false);
    anade("área, 4 cubetas", [](Cosas c) { return por_cubetas(c, 4); }, true);
    anade("área, 16 cubetas", [](Cosas c) { return por_cubetas(c, 16); }, true);
    anade("área, 32 cubetas", [](Cosas c) { return por_cubetas(c, 32); }, true);
    anade("área, todos los cortes", por_area, true);
    guarda(arboles.back().second, "lista.arbol");
    const Rayos r = rayos(arboles.back().second, e);
    std::println("{} triángulos, {} rayos de cámara y {} de rebote", e.size(), r.camara.size(), r.rebote.size());
    std::println("{:<24}{:>9}{:>8}{:>8}{:>12}{:>9}{:>12}", "", "nodos", "coste", "cajas", "triángulos", "cajas", "triángulos");
    std::vector<float> buenos;
    for (const auto& [nombre, a] : arboles) {
        std::print("{:<24}{:>9}{:>8.1f}", nombre, a.nodos.size(), a.coste());
        std::size_t k = 0, mal = 0;
        for (const auto& grupo : {r.camara, r.rebote}) {
            Cuenta c;
            for (const Rayo& x : grupo) {
                const float t = recorre(a, e, x, c).t;
                if (buenos.size() <= k) buenos.push_back(t);
                mal += buenos[k++] != t ? 1 : 0;
            }
            const auto n = static_cast<double>(grupo.size());
            std::print("{:>8.1f}{:>12.1f}", static_cast<double>(c.nodos) / n, static_cast<double>(c.triangulos) / n);
        }
        std::println("{}", mal == 0 ? "" : std::format("  {} mal", mal));
        std::fflush(stdout);
    }
}
