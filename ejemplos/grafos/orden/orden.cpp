#include <algorithm>
#include <cstdio>
#include <map>
#include <string>
#include <vector>

/** De cada archivo, los que se hacen con él. */
using Grafo = std::map<std::string, std::vector<std::string>>;

// region: orden
struct Resultado {
    std::vector<std::string> orden, ciclo;
};

Resultado en_que_orden(const Grafo& g) {
    enum Estado { SIN_VER, ABIERTO, CERRADO };
    std::map<std::string, Estado> estado;
    std::vector<std::string> abiertos;
    Resultado r;
    const auto visitar = [&](this const auto& visitar, const std::string& v) -> void {
        estado[v] = ABIERTO;
        abiertos.push_back(v);
        for (const std::string& w : g.at(v)) {
            if (estado[w] == ABIERTO) r.ciclo.assign(std::ranges::find(abiertos, w), abiertos.end());
            if (estado[w] == SIN_VER) visitar(w);
        }
        abiertos.pop_back();
        estado[v] = CERRADO;
        r.orden.push_back(v);
    };
    for (const auto& [v, _] : g)
        if (estado[v] == SIN_VER) visitar(v);
    std::ranges::reverse(r.orden);
    return r;
}
// endregion

void ensenar(const Grafo& g) {
    const auto [orden, ciclo] = en_que_orden(g);
    for (std::size_t i = 0; ciclo.empty() && i < orden.size(); ++i)
        std::printf("%2zu  %s\n", i + 1, orden[i].c_str());
    if (ciclo.empty()) return;
    std::printf("no hay ningún orden:");
    for (const std::string& v : ciclo) std::printf(" %s ->", v.c_str());
    std::printf(" %s\n", ciclo.front().c_str());
}

int main() {
    // region: archivos
    Grafo g{{"tablero.hpp", {"principal.o", "tablero.o"}},
            {"principal.cpp", {"principal.o"}},
            {"tablero.cpp", {"tablero.o"}},
            {"principal.o", {"juego"}},
            {"tablero.o", {"juego"}},
            {"juego", {}}};
    ensenar(g);
    g["juego"].push_back("piezas.txt");       // el juego escribe la lista de piezas
    g["piezas.txt"].push_back("tablero.hpp");  // y la cabecera se genera con esa lista
    ensenar(g);
    // endregion
}
