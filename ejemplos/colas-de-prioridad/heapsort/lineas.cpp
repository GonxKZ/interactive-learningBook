#include <algorithm>
#include <cstdio>
#include <random>

#include "cache.hpp"
#include "heapsort.hpp"

template <class Ordena>
void probar(const char* nombre, Ordena ordena, std::vector<Vigilado> v) {
    const double n = double(v.size());
    Vigilado::cache = Cache{};
    Vigilado::comparaciones = 0;
    ordena(v);
    std::printf("%-18s %14.1f %18.2f%s\n", nombre, double(Vigilado::comparaciones) / n,
                double(Vigilado::cache.fallos) / n, std::ranges::is_sorted(v, {}, &Vigilado::valor) ? "" : "  MAL");
}

int main() {
    std::mt19937 azar(1964);
    std::vector<Vigilado> v(1'000'000);
    for (Vigilado& x : v) x.valor = int(azar() >> 1);
    std::printf("por cada número     comparaciones    líneas traídas\n");
    probar("heapsort", [](auto& t) { heapsort(t); }, v);
    probar("std::sort", [](auto& t) { std::sort(t.begin(), t.end()); }, v);
    probar("std::stable_sort", [](auto& t) { std::stable_sort(t.begin(), t.end()); }, v);
}
