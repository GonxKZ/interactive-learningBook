#include <print>

#include "mejorar.hpp"

int main() {
    const Escena e = claustro();
    const Arbol buena = abre_arbol("lista.arbol");
    const Rayos r = rayos(buena, e);
    std::size_t mal = 0;
    std::println("{:<26}{:>8}{:>8}{:>12}{:>9}{:>12}", "", "coste", "cajas", "triángulos", "cajas", "triángulos");
    const auto fila = [&](const char* nombre, const Arbol& a) {
        std::print("{:<26}{:>8.1f}", nombre, a.coste());
        for (const auto& grupo : {r.camara, r.rebote}) {
            Cuenta c, otra;
            for (const Rayo& x : grupo) mal += recorre(a, e, x, c).t != recorre(buena, e, x, otra).t ? 1 : 0;
            const auto n = static_cast<double>(grupo.size());
            std::print("{:>8.1f}{:>12.1f}", static_cast<double>(c.nodos) / n, static_cast<double>(c.triangulos) / n);
        }
        std::println("");
        std::fflush(stdout);
    };
    fila("área, todos los cortes", buena);
    const std::vector<Clave> k = claves(e);
    Suelto s{e, k};
    fila("por la curva", s.tiende());
    int desde = 7;
    for (const char* cual : {"y una pasada", "dos", "tres"}) s.pasada(desde), fila(cual, s.tiende()), desde *= 2;
    std::println("rayos con otra respuesta: {}", mal);
}
