// Cuántas líneas de 64 bytes se traen para que un rayo recorra el árbol.
#include <print>
#include <set>

#include "arbol.hpp"

// Los nodos que mira un rayo, en orden.
std::vector<std::uint32_t> visita(const Arbol& a, const Escena& e, Rayo r) {
    std::vector<std::uint32_t> mira, pendientes{0};
    const Listo l{r};
    while (!pendientes.empty()) {
        const std::uint32_t i = pendientes.back();
        const Nodo& nodo = a.nodos[i];
        pendientes.pop_back(), mira.push_back(i);
        if (!toca(nodo.caja, r, l)) continue;
        if (nodo.cuantas == 0) {
            const bool al_reves = l.atras[nodo.eje];
            pendientes.push_back(al_reves ? i + 1 : nodo.otro);
            pendientes.push_back(al_reves ? nodo.otro : i + 1);
            continue;
        }
        for (std::uint32_t k = 0; k < nodo.cuantas; ++k) r.hasta = std::min(r.hasta, cruza(r, e[a.orden[nodo.otro + k]]));
    }
    return mira;
}

int main() {
    const Escena e = claustro();
    const Arbol a = abre_arbol("cortados.arbol");
    const Rayos r = rayos(a, e);
    // El mismo árbol, con los nodos puestos por niveles.
    std::vector<std::size_t> por_niveles(a.nodos.size());
    std::vector<std::uint32_t> cola{0};
    for (std::size_t k = 0; k < cola.size(); ++k) {
        por_niveles[cola[k]] = k;
        if (a.nodos[cola[k]].cuantas == 0) cola.push_back(cola[k] + 1), cola.push_back(a.nodos[cola[k]].otro);
    }
    std::println("{} nodos", a.nodos.size());
    std::println("{:<34}{:>10}{:>16}{:>18}", "", "bytes", "en dos líneas", "líneas por rayo");
    const auto fila = [&](const char* como, std::size_t bytes, bool hondo) {
        const auto donde = [&](std::uint32_t i) { return (hondo ? i : por_niveles[i]) * bytes; };
        long lineas = 0, partidos = 0;
        for (std::uint32_t i = 0; i < a.nodos.size(); ++i) partidos += donde(i) / 64 != (donde(i) + bytes - 1) / 64 ? 1 : 0;
        for (const Rayo& x : r.rebote) {
            std::set<std::size_t> suyas;
            for (const std::uint32_t i : visita(a, e, x)) suyas.insert({donde(i) / 64, (donde(i) + bytes - 1) / 64});
            lineas += static_cast<long>(suyas.size());
        }
        std::println("{:<34}{:>10}{:>14.0f} %{:>18.1f}", como, bytes, 100.0 * static_cast<double>(partidos) / static_cast<double>(a.nodos.size()),
                     static_cast<double>(lineas) / static_cast<double>(r.rebote.size()));
    };
    fila("el primer hijo detrás", 32, true);
    fila("lo mismo, con dos punteros", 40, true);
    fila("por niveles", 32, false);
}
