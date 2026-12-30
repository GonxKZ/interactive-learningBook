#include <algorithm>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

struct Punto {
    double x, y;
};
double separados(Punto a, Punto b) { return std::hypot(a.x - b.x, a.y - b.y); }

struct Cuenta {
    double largo;
    std::size_t guarda;  // bytes además de los puntos
};

/** Guarda todas las parejas, las ordena y se queda con las que unen algo. */
Cuenta kruskal(const std::vector<Punto>& puntos) {
    struct Pareja {
        double largo;
        int a, b;
    };
    const int n = static_cast<int>(puntos.size());
    std::vector<Pareja> todas;
    todas.reserve(static_cast<std::size_t>(n) * (n - 1) / 2);
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b) todas.push_back({separados(puntos[a], puntos[b]), a, b});
    std::ranges::sort(todas, {}, &Pareja::largo);
    std::vector<int> jefe(n);
    std::iota(jefe.begin(), jefe.end(), 0);
    const auto buscar = [&](int v) {
        while (jefe[v] != v) v = jefe[v] = jefe[jefe[v]];
        return v;
    };
    double largo = 0;
    for (const auto& [cuanto, a, b] : todas)
        if (const int una = buscar(a), otra = buscar(b); una != otra) jefe[una] = otra, largo += cuanto;
    return {largo, todas.size() * sizeof(Pareja) + n * sizeof(int)};
}

// region: dijkstra
/** De cada punto que falta solo recuerda a cuánto queda del árbol. La distancia entre dos se calcula al hacer falta. */
Cuenta prim(const std::vector<Punto>& puntos) {
    std::vector<double> queda(puntos.size(), INFINITY);
    std::vector<bool> dentro(puntos.size());
    double largo = 0;
    std::size_t ultimo = 0;
    queda[0] = 0;
    for (std::size_t vuelta = 0; vuelta < puntos.size(); ++vuelta) {
        dentro[ultimo] = true;
        largo += queda[ultimo];
        std::size_t proximo = ultimo;
        for (std::size_t v = 0; v < puntos.size(); ++v) {
            if (dentro[v]) continue;
            queda[v] = std::min(queda[v], separados(puntos[ultimo], puntos[v]));
            if (proximo == ultimo || queda[v] < queda[proximo]) proximo = v;
        }
        ultimo = proximo;
    }
    return {largo, puntos.size() * sizeof(double) + puntos.size() / 8};
}
// endregion

int main() {
    std::mt19937 azar(8);
    std::uniform_real_distribution<double> donde(0, 100);
    std::vector<Punto> puntos(8192);
    for (Punto& p : puntos) p = {donde(azar), donde(azar)};
    const Cuenta k = kruskal(puntos), p = prim(puntos);
    std::printf("%zu puntos y %zu parejas\n", puntos.size(), puntos.size() * (puntos.size() - 1) / 2);
    std::printf("Kruskal   largo %.6f   guarda %9zu KiB\n", k.largo, k.guarda / 1024);
    std::printf("Prim      largo %.6f   guarda %9zu KiB\n", p.largo, p.guarda / 1024);
}
