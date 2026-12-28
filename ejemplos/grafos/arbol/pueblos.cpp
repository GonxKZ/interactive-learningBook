#include <algorithm>
#include <cstdio>
#include <functional>
#include <numeric>
#include <queue>
#include <tuple>
#include <vector>

enum { ALBA, BREZO, CARDO, DUNA, ENCINA, FRESNO, HAYA, CUANTOS };
const char* const NOMBRES[]{"Alba", "Brezo", "Cardo", "Duna", "Encina", "Fresno", "Haya"};

// region: carreteras
struct Tramo {
    int km, a, b;
};
const std::vector<Tramo> TRAMOS{{7, ALBA, BREZO},   {4, ALBA, CARDO},    {9, BREZO, DUNA},   {3, BREZO, CARDO},
                                {8, CARDO, DUNA},   {11, CARDO, ENCINA}, {2, DUNA, ENCINA},  {10, DUNA, FRESNO},
                                {5, ENCINA, FRESNO}, {12, FRESNO, HAYA}, {6, ENCINA, HAYA}};
// endregion

void escribir(const char* que, const Tramo& uno) {
    std::printf("%2d km  %s y %s%s\n", uno.km, NOMBRES[uno.a], NOMBRES[uno.b], que);
}

// region: kruskal
int kruskal(std::vector<Tramo> tramos) {
    std::vector<int> jefe(CUANTOS);
    std::iota(jefe.begin(), jefe.end(), 0);
    const auto buscar = [&](int v) {
        while (jefe[v] != v) v = jefe[v];
        return v;
    };
    std::ranges::sort(tramos, {}, &Tramo::km);
    int total = 0;
    for (const Tramo& uno : tramos) {
        const int a = buscar(uno.a), b = buscar(uno.b);
        escribir(a == b ? "    ya estaban unidos" : "", uno);
        if (a == b) continue;
        jefe[a] = b;
        total += uno.km;
    }
    return total;
}
// endregion

// region: prim
int prim(const std::vector<std::vector<Tramo>>& desde, int origen) {
    std::vector<bool> dentro(CUANTOS);
    std::priority_queue<std::tuple<int, int, int>, std::vector<std::tuple<int, int, int>>, std::greater<>> cola;
    const auto meter = [&](int v) {
        dentro[v] = true;
        for (const Tramo& uno : desde[v])
            if (!dentro[uno.b]) cola.emplace(uno.km, uno.a, uno.b);
    };
    int total = 0;
    meter(origen);
    while (!cola.empty()) {
        const auto [km, a, b] = cola.top();
        cola.pop();
        if (dentro[b]) continue;
        escribir("", {km, a, b});
        total += km;
        meter(b);
    }
    return total;
}
// endregion

int main() {
    std::puts("Kruskal, de menor a mayor");
    std::printf("%2d km en total\n\nPrim, desde Alba\n", kruskal(TRAMOS));
    std::vector<std::vector<Tramo>> desde(CUANTOS);
    for (const auto [km, a, b] : TRAMOS) desde[a].push_back({km, a, b}), desde[b].push_back({km, b, a});
    std::printf("%2d km en total\n", prim(desde, ALBA));
}
