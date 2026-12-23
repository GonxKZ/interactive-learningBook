#include <algorithm>
#include <chrono>
#include <cstdlib>
#include <print>
#include <random>
#include <vector>

int por_entero(void const* a, void const* b) {
    int x = *static_cast<int const*>(a), y = *static_cast<int const*>(b);
    return (x > y) - (x < y);
}

template <typename Ordenar>
double mejor_de_cinco(std::vector<int> const& datos, Ordenar ordenar) {
    double mejor = 1e9;
    for (int vez = 0; vez < 5; ++vez) {
        std::vector copia = datos;
        auto antes = std::chrono::steady_clock::now();
        ordenar(copia);
        std::chrono::duration<double, std::milli> tarda = std::chrono::steady_clock::now() - antes;
        if (!std::ranges::is_sorted(copia)) std::abort();
        mejor = std::min(mejor, tarda.count());
    }
    return mejor;
}

int main() {
    std::mt19937 azar(1);
    std::vector<int> datos(5'000'000);
    for (int& dato : datos) dato = static_cast<int>(azar());

    double con_qsort = mejor_de_cinco(datos, [](std::vector<int>& v) {
        std::qsort(v.data(), v.size(), sizeof v[0], por_entero);
    });
    double con_sort = mejor_de_cinco(datos, [](std::vector<int>& v) {
        std::sort(v.begin(), v.end());
    });
    std::println("qsort      {:5.0f} ms", con_qsort);
    std::println("std::sort  {:5.0f} ms", con_sort);
    std::println("proporción {:5.1f}", con_qsort / con_sort);
}
