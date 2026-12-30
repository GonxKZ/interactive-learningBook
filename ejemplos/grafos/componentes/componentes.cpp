#include <algorithm>
#include <cstdio>

#include "wiki.hpp"

// region: dfs
/** Entra en todo lo que se alcanza desde v y lo apunta al salir. */
void visitar(const Enlaces& g, int v, std::vector<bool>& visto, std::vector<int>& salidas) {
    visto[v] = true;
    for (const int w : g[v])
        if (!visto[w]) visitar(g, w, visto, salidas);
    salidas.push_back(v);
}
// endregion

Enlaces al_reves(const Enlaces& g) {
    Enlaces otro(g.size());
    for (int v = 0; v < static_cast<int>(g.size()); ++v)
        for (const int w : g[v]) otro[w].push_back(v);
    return otro;
}

// region: grupos
std::vector<std::vector<int>> grupos(const Enlaces& g) {
    const Enlaces reves = al_reves(g);
    std::vector<int> salidas;
    std::vector<bool> visto(g.size());
    for (int v = 0; v < static_cast<int>(g.size()); ++v)
        if (!visto[v]) visitar(reves, v, visto, salidas);

    std::vector<std::vector<int>> todos;
    visto.assign(g.size(), false);
    std::ranges::reverse(salidas);  // primero, el que salió el último
    for (const int v : salidas)
        if (!visto[v]) visitar(g, v, visto, todos.emplace_back());
    return todos;
}
// endregion

int main() {
    const std::vector<std::vector<int>> todos = grupos(WIKI);
    std::vector<int> suyo(WIKI.size());
    for (int i = 0; i < static_cast<int>(todos.size()); ++i)
        for (const int v : todos[i]) suyo[v] = i;
    for (int i = 0; i < static_cast<int>(todos.size()); ++i) {
        std::printf("grupo %d:", i + 1);
        for (const int v : todos[i]) std::printf(" %s", PAGINAS[v].c_str());
        std::vector<int> sale;
        for (const int v : todos[i])
            for (const int w : WIKI[v])
                if (suyo[w] != i) sale.push_back(suyo[w] + 1);
        std::ranges::sort(sale);
        sale.erase(std::ranges::unique(sale).begin(), sale.end());
        std::printf(sale.empty() ? "  (de aquí no se sale)" : "  lleva a los grupos");
        for (const int otro : sale) std::printf(" %d", otro);
        std::puts("");
    }
}
