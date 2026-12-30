#include <print>

#include "grafo.hpp"

// Lo mismo con un árbol. El trozo de un nivel entra entero en el de encima,
// y su borde se queda fijo hasta que se junta con el vecino.
std::vector<Trozo> sube(const std::vector<Punto>& puntos, const std::vector<Trozo>& nivel) {
    std::vector<Grupo> grupos;
    std::vector<int> todos;
    for (const Trozo& t : nivel) todos.push_back(static_cast<int>(todos.size())), grupos.push_back({t, 0, {}, {}});
    std::vector<Trozo> arriba;
    std::set<int> hechos;
    for (const std::vector<int>& cuatro : agrupa(grupos, todos))
        for (std::size_t i = 0; i < cuatro.size(); i += 2) {
            Trozo junto = nivel[cuatro[i]];
            if (i + 1 < cuatro.size()) junto.append_range(nivel[cuatro[i + 1]]);
            arriba.push_back(simplifica(puntos, junto, CABEN, borde(junto)));
        }
    return arriba;
}

int main() {
    const Rosquilla r;
    const Grafo g{r};
    std::vector<Trozo> arbol;
    parte(r.puntos, r.triangulos, CABEN, arbol);
    std::println("nivel   en un árbol   repartiendo   grupos    error");
    for (int n = 0; n <= g.grupos.back().nivel; ++n) {
        std::size_t suma = 0, otra = 0, cuantos = 0;
        double error = 0;
        for (const Grupo& x : g.grupos)
            if (x.nivel == n) suma += x.triangulos.size(), ++cuantos, error = std::max(error, x.suya.error);
        for (const Trozo& t : arbol) otra += t.size();
        std::println("{:>5}{:>14}{:>14}{:>9}{:>9.4f}", n, otra, suma, cuantos, error);
        if (arbol.size() > 1) arbol = sube(r.puntos, arbol);
    }
}
