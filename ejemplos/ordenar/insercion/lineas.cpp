#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

#include "espia.hpp"

/** Una caché con 8 vías que tira la línea que lleva más tiempo sin usarse. */
class Cache {
public:
    explicit Cache(std::size_t bytes) : conjuntos_(bytes / 64 / 8), lineas_(bytes / 64) {}
    long fallos = 0;
    void mirar(const int* p) {
        const std::uint64_t linea = reinterpret_cast<std::uintptr_t>(p) / 64;
        std::uint64_t anterior = linea;
        for (std::size_t i = linea % conjuntos_ * 8, fin = i + 8; i < fin; ++i) {
            std::swap(lineas_[i], anterior);
            if (anterior == linea) return;
        }
        ++fallos;
    }

private:
    std::size_t conjuntos_;
    std::vector<std::uint64_t> lineas_;
};

Cache cache(32 * 1024);

// region: insercion
void insercion(Espia v, std::ptrdiff_t n) {
    for (std::ptrdiff_t i = 1; i < n; ++i) {
        const int x = v[i];
        std::ptrdiff_t j = i;
        for (; j > 0 && x < v[j - 1]; --j) v[j] = v[j - 1];
        v[j] = x;
    }
}

/** Si `al_final`, los trozos de 16 o menos se quedan como están y al acabar se da una sola pasada. */
void quicksort(Espia v, std::ptrdiff_t n, bool al_final) {
    while (n > 16) {
        const int pivote = std::max(std::min(+v[0], +v[n / 2]), std::min(std::max(+v[0], +v[n / 2]), +v[n - 1]));
        std::ptrdiff_t i = -1, j = n;
        while (true) {
            do ++i;
            while (v[i] < pivote);
            do --j;
            while (pivote < v[j]);
            if (i >= j) break;
            std::swap(v[i], v[j]);
        }
        quicksort(v + j + 1, n - j - 1, al_final);
        n = j + 1;
    }
    if (!al_final) insercion(v, n);
}
// endregion

int main() {
    constexpr int N = 1 << 20;
    Espia::al_mirar = [](const int* p) { cache.mirar(p); };
    std::mt19937 azar(4);
    std::vector<int> datos(N);
    for (int& x : datos) x = static_cast<int>(azar() >> 1);
    std::puts("líneas que se traen por cada mil números");
    for (bool al_final : {true, false}) {
        std::vector<int> v = datos;
        cache = Cache(32 * 1024);
        quicksort(Espia{v.data()}, N, al_final);
        if (al_final) insercion(Espia{v.data()}, N);
        if (!std::is_sorted(v.begin(), v.end())) std::abort();
        std::printf("%-26s %6.0f\n", al_final ? "una pasada al final" : "cada trozo, en el momento", 1000.0 * cache.fallos / N);
    }
}
