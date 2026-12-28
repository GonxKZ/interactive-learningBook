#include <algorithm>
#include <cstdio>
#include <limits>
#include <optional>
#include <string>
#include <string_view>

#include "montes.hpp"

constexpr int NUNCA = std::numeric_limits<int>::max(), NADIE = -1;

/** Dijkstra, sin mirar si los gastos son negativos. */
std::vector<int> dijkstra(int origen) {
    std::vector<int> lejos(CUANTOS, NUNCA);
    std::vector<bool> cerrado(CUANTOS);
    lejos[origen] = 0;
    for (;;) {
        int v = NADIE;
        for (int u = 0; u < CUANTOS; ++u)
            if (!cerrado[u] && lejos[u] != NUNCA && (v == NADIE || lejos[u] < lejos[v])) v = u;
        if (v == NADIE) return lejos;
        cerrado[v] = true;
        for (const Tramo& t : TRAMOS)
            if (t.de == v && !cerrado[t.a]) lejos[t.a] = std::min(lejos[t.a], lejos[v] + t.gasto());
    }
}

// region: bellman-ford
/** Una pasada por todos los tramos. Devuelve el último pueblo que ha mejorado, si lo hay. */
int pasada(const std::vector<Tramo>& tramos, std::vector<int>& lejos, std::vector<int>& por) {
    int ultimo = NADIE;
    for (const Tramo& t : tramos) {
        if (lejos[t.de] == NUNCA || lejos[t.de] + t.gasto() >= lejos[t.a]) continue;
        lejos[t.a] = lejos[t.de] + t.gasto();
        por[t.a] = t.de;
        ultimo = t.a;
    }
    return ultimo;
}
// endregion

void fila(const char* que, const std::vector<int>& lejos) {
    std::printf("%-12s", que);
    for (const int x : lejos) std::printf("%8s", x == NUNCA ? "-" : std::to_string(x).c_str());
    std::puts("");
}

/** Pasadas hasta que nada cambie. Si a la sexta aún cambia algo hay un ciclo, y se devuelve un pueblo al que alcanza. */
int bellman_ford(const std::vector<Tramo>& tramos, std::vector<int>& lejos, std::vector<int>& por, bool contar) {
    lejos.assign(CUANTOS, NUNCA), por.assign(CUANTOS, NADIE);
    lejos[VALLE] = 0;
    for (int vuelta = 1; vuelta <= CUANTOS; ++vuelta) {
        const int ultimo = pasada(tramos, lejos, por);
        if (ultimo == NADIE) return NADIE;
        if (contar) fila(("pasada " + std::to_string(vuelta)).c_str(), lejos);
        if (vuelta == CUANTOS) return ultimo;
    }
    return NADIE;
}

void pasadas() {
    std::vector<int> lejos, por;
    std::printf("%-12s", "desde Valle");
    for (const char* n : NOMBRES) std::printf("%8s", n);
    std::puts("");
    fila("Dijkstra", dijkstra(VALLE));
    bellman_ford(TRAMOS, lejos, por, true);
}

void altura() {
    // region: reducir
    /** Lo que gastaría en subir desde cada pueblo hasta la altura de Puerto. */
    const auto falta = [](int pueblo) { return (METROS[PUERTO] - METROS[pueblo]) / 20; };
    std::puts("tramo              gasto  sin la altura");
    for (const Tramo& t : TRAMOS)
        std::printf("%-6s -> %-6s  %6d  %6d\n", NOMBRES[t.de], NOMBRES[t.a], t.gasto(),
                    t.gasto() + falta(t.a) - falta(t.de));
    // endregion
}

void errata() {
    std::vector<int> lejos, por;
    // region: ciclo
    std::vector<Tramo> malos = TRAMOS;
    malos[1].roce -= 15;  // de Faro a Sima, la bajada restada dos veces
    int v = bellman_ford(malos, lejos, por, false);
    if (v == NADIE) return;
    for (int i = 0; i < CUANTOS; ++i) v = por[v];
    std::string vuelta = NOMBRES[v];
    int total = 0;
    for (int u = v; u != v || total == 0; u = por[u]) {
        for (const Tramo& t : malos)
            if (t.de == por[u] && t.a == u) total += t.gasto();
        vuelta = std::string(NOMBRES[por[u]]) + " -> " + vuelta;
    }
    std::printf("%s, %d en cada vuelta\n", vuelta.c_str(), total);
    // endregion
}

int main(int cuantos, char** argumentos) {
    const std::string_view que = cuantos > 1 ? argumentos[1] : "";
    if (que == "pasadas") pasadas();
    if (que == "altura") altura();
    if (que == "errata") errata();
}
