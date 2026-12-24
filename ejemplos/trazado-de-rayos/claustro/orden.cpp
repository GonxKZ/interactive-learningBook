// Lo que se gana mirando antes el hijo más cercano.
#include <print>

#include "arbol.hpp"

enum class Como { CERCA, SIEMPRE_EL_MISMO, LEJOS, SIN_ACORTAR };

Cuenta recorre(const Arbol& a, const Escena& e, Rayo r, Como como) {
    const Listo l{r};
    Cuenta c;
    std::vector<std::uint32_t> pendientes{0};
    while (!pendientes.empty()) {
        const std::uint32_t i = pendientes.back();
        const Nodo& nodo = a.nodos[i];
        pendientes.pop_back(), ++c.nodos;
        if (!toca(nodo.caja, r, l)) continue;
        if (nodo.cuantas == 0) {
            const bool primero = como == Como::SIEMPRE_EL_MISMO || (como == Como::LEJOS) == l.atras[nodo.eje];
            pendientes.push_back(primero ? nodo.otro : i + 1);
            pendientes.push_back(primero ? i + 1 : nodo.otro);
        }
        for (std::uint32_t k = 0; k < nodo.cuantas; ++k) {
            ++c.triangulos;
            const float d = cruza(r, e[a.orden[nodo.otro + k]]);
            if (como != Como::SIN_ACORTAR) r.hasta = std::min(r.hasta, d);
        }
    }
    return c;
}

int main() {
    const Escena e = claustro();
    const Arbol a = abre_arbol("cortados.arbol");
    const Rayos r = rayos(a, e);
    std::println("{:<34}{:>8}{:>12}{:>9}{:>12}", "", "cajas", "triángulos", "cajas", "triángulos");
    for (const auto& [nombre, como] : {std::pair{"primero el más cercano", Como::CERCA}, std::pair{"siempre el que va detrás del padre", Como::SIEMPRE_EL_MISMO},
                                       std::pair{"primero el más lejano", Como::LEJOS}, std::pair{"sin acortar el rayo", Como::SIN_ACORTAR}}) {
        std::print("{:<34}", nombre);
        for (const auto* grupo : {&r.camara, &r.rebote}) {
            Cuenta suma;
            for (const Rayo& x : *grupo) {
                const Cuenta c = recorre(a, e, x, como);
                suma.nodos += c.nodos, suma.triangulos += c.triangulos;
            }
            const auto n = static_cast<double>(grupo->size());
            std::print("{:>{}.1f}{:>12.1f}", static_cast<double>(suma.nodos) / n, grupo == &r.camara ? 8 : 9, static_cast<double>(suma.triangulos) / n);
        }
        std::println("");
    }
}
