#include <algorithm>
#include <print>
#include <vector>

// region: grafo
struct Paso {
    int faltan = 0;            // cuántos pasos tienen que acabar antes
    std::vector<int> detras;   // los que esperan a este
};

using Grafo = std::vector<Paso>;

int anade(Grafo& g, std::vector<int> antes) {
    const int nuevo = static_cast<int>(g.size());
    g.push_back({static_cast<int>(antes.size()), {}});
    for (int a : antes)
        g[static_cast<std::size_t>(a)].detras.push_back(nuevo);
    return nuevo;
}

// El último paso de ordenar n: las dos mitades y n pasos de mezcla en fila.
int ordena(Grafo& g, int n) {
    if (n == 1) return anade(g, {});
    const int izquierda = ordena(g, n / 2);
    const int derecha = ordena(g, n - n / 2);
    int ultimo = anade(g, {izquierda, derecha});
    for (int k = 1; k < n; ++k) ultimo = anade(g, {ultimo});
    return ultimo;
}
// endregion

struct Final { int turnos, llenos; };

// region: voraz
Final planifica(Grafo g, std::size_t trabajadores) {
    std::vector<int> listos;
    for (std::size_t p = 0; p < g.size(); ++p)
        if (g[p].faltan == 0) listos.push_back(static_cast<int>(p));
    Final f{0, 0};
    while (!listos.empty()) {
        const auto hoy = std::min(trabajadores, listos.size());
        std::vector<int> despues(listos.begin()
                                     + static_cast<std::ptrdiff_t>(hoy),
                                 listos.end());
        for (std::size_t k = 0; k < hoy; ++k)
            for (int d : g[static_cast<std::size_t>(listos[k])].detras)
                if (--g[static_cast<std::size_t>(d)].faltan == 0)
                    despues.push_back(d);
        listos = std::move(despues);
        ++f.turnos;
        f.llenos += hoy == trabajadores;
    }
    return f;
}
// endregion

int main() {
    Grafo g;
    ordena(g, 64);
    const double trabajo = static_cast<double>(g.size());
    const double profundidad = planifica(g, g.size()).turnos;
    std::println("trabajo {}, profundidad {}\n", trabajo, profundidad);
    std::println("{:>3}{:>13}{:>8}{:>11}{:>9}{:>12}", "P", "como poco",
                 "turnos", "como mucho", "llenos", "aceleración");
    for (std::size_t p : {1, 2, 3, 4, 8, 16, 64}) {
        const Final f = planifica(g, p);
        const double cupo = trabajo / static_cast<double>(p);
        std::println("{:>3}{:>13.1f}{:>8}{:>11.1f}{:>9}{:>12.1f}", p,
                     std::max(cupo, profundidad), f.turnos,
                     cupo + profundidad, f.llenos, trabajo / f.turnos);
    }
}
