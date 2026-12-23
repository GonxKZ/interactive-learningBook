#include <algorithm>
#include <cstdio>

#include "wiki.hpp"

// region: dfs
struct Relojes {
    std::vector<int> entra, sale;
    std::vector<int> desde;  // por quién se llegó
};

/** Recorre el grafo entero y apunta en qué momento se entra en cada vértice y en cuál se sale. */
Relojes en_profundidad(const Enlaces& g) {
    const auto n = static_cast<int>(g.size());
    Relojes r{std::vector<int>(n), std::vector<int>(n), std::vector<int>(n, -1)};
    struct Abierto {
        int v;
        std::size_t siguiente;  // el primer enlace que le queda por mirar
    };
    std::vector<Abierto> pila;
    int hora = 0;
    const auto abrir = [&](int v, int quien) {
        r.entra[v] = ++hora;
        r.desde[v] = quien;
        pila.push_back({v, 0});
    };
    for (int origen = 0; origen < n; ++origen) {
        if (r.entra[origen] == 0) abrir(origen, -1);
        while (!pila.empty()) {
            auto& [v, siguiente] = pila.back();
            if (siguiente == g[v].size()) {
                r.sale[v] = ++hora;
                pila.pop_back();
            } else if (const int w = g[v][siguiente++]; r.entra[w] == 0) {
                abrir(w, v);
            }
        }
    }
    return r;
}
// endregion

/** Rellena hasta seis letras, contando la «é» como una. */
std::string a_seis(const std::string& nombre) {
    const auto letras = std::ranges::count_if(nombre, [](unsigned char c) { return (c & 0xC0) != 0x80; });
    return nombre + std::string(static_cast<std::size_t>(6 - letras), ' ');
}

int main() {
    const auto [entra, sale, desde] = en_profundidad(WIKI);
    const int final = 2 * static_cast<int>(WIKI.size());
    std::vector<int> orden(WIKI.size());
    for (int v = 0; v < static_cast<int>(WIKI.size()); ++v) orden[v] = v;
    std::ranges::sort(orden, {}, [&](int v) { return entra[v]; });

    std::printf("%6s", "");
    for (int h = 1; h <= final; ++h) std::printf("%3d", h);
    std::puts("");
    for (const int v : orden) {
        std::printf("%s", a_seis(PAGINAS[v]).c_str());
        for (int h = 1; h <= sale[v]; ++h)
            std::printf("%s", h < entra[v] ? "   " : h == entra[v] ? "  |" : h == sale[v] ? "--|" : "---");
        std::puts("");
    }
    std::puts("");
    for (const int v : orden)
        for (const int w : WIKI[v]) {
            const char* clase = desde[w] == v                                   ? "del árbol"
                                : entra[v] < entra[w]                           ? "hacia delante"
                                : entra[w] < entra[v] && sale[v] < sale[w]      ? "hacia atrás"
                                                                                : "de lado";
            std::printf("%s -> %s  %s\n", a_seis(PAGINAS[v]).c_str(), a_seis(PAGINAS[w]).c_str(), clase);
        }
}
