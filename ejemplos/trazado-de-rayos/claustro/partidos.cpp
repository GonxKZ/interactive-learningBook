#include <print>

#include "partir.hpp"

int main() {
    std::println("{:<24}{:>9}{:>9}{:>8}{:>8}{:>12}{:>9}{:>12}", "", "nodos", "en hojas", "coste", "cajas", "triángulos", "cajas", "triángulos");
    std::size_t mal = 0;
    for (const int cuerdas : {300, 0}) {
        const Escena e = claustro(cuerdas);
        const Arbol lista = cuerdas > 0 ? abre_arbol("lista.arbol") : Constructor{cosas_de(e), por_area, true}.a;
        const Rayos r = rayos(lista, e);
        const auto fila = [&](const char* nombre, const Arbol& a) {
            std::print("{:<24}{:>9}{:>9}{:>8.1f}", nombre, a.nodos.size(), a.orden.size(), a.coste());
            for (const auto& grupo : {r.camara, r.rebote}) {
                Cuenta c, otra;
                for (const Rayo& x : grupo) mal += recorre(a, e, x, c).t != recorre(lista, e, x, otra).t ? 1 : 0;
                const auto n = static_cast<double>(grupo.size());
                std::print("{:>8.1f}{:>12.1f}", static_cast<double>(c.nodos) / n, static_cast<double>(c.triangulos) / n);
            }
            std::println("");
        };
        fila(cuerdas > 0 ? "repartir los triángulos" : "sin las cuerdas", lista);
        if (cuerdas == 0) continue;
        const Arbol cortados = Partidor{e}.a;
        guarda(cortados, "cortados.arbol");
        fila("o cortarlos", cortados);
    }
    std::println("{} rayos con otra respuesta", mal);
}
