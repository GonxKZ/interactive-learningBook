#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

#include "quicksort.hpp"
#include "radix.hpp"
#include "reloj.hpp"

// region: medir
/** Ordena la lista en trozos de n y devuelve los nanosegundos por elemento. */
template <class T, class Ordenar>
double medir(std::vector<T> v, std::size_t n, Ordenar ordenar) {
    const double antes = nanosegundos();
    for (std::size_t i = 0; i + n <= v.size(); i += n) ordenar(&v[i], static_cast<std::ptrdiff_t>(n));
    const double despues = nanosegundos();
    for (std::size_t i = 0; i + n <= v.size(); i += n)
        if (!std::is_sorted(&v[i], &v[i] + n)) std::abort();
    return (despues - antes) / static_cast<double>(v.size());
}
// endregion

int main() {
    constexpr std::size_t MIL = 1 << 10, MILLON = 1 << 20;
    std::mt19937 azar(1962);
    std::vector<int> todos(16 * MILLON);
    for (int& x : todos) x = static_cast<int>(azar() >> 1);
    const std::vector<int> primeros(todos.begin(), todos.begin() + 2 * MILLON);

    for (int tanda = 0; tanda < 5; ++tanda)
        for (std::size_t n : {std::size_t{16}, MIL / 4, 8 * MIL, 256 * MIL, 2 * MILLON, 16 * MILLON}) {
            const std::vector<int>& datos = n > 2 * MILLON ? todos : primeros;
            const auto fila = [&](const char* nombre, auto ordenar) {
                std::printf("%zu %s %.2f\n", n, nombre, medir(datos, n, ordenar));
                std::fflush(stdout);
            };
            fila("std::sort", [](int* v, std::ptrdiff_t k) { std::sort(v, v + k); });
            fila("quicksort-con-salto", quicksort<con_salto>);
            fila("quicksort-sin-salto", quicksort<sin_salto>);
            fila("std::stable_sort", [](int* v, std::ptrdiff_t k) { std::stable_sort(v, v + k); });
            fila("heapsort", [](int* v, std::ptrdiff_t k) { std::make_heap(v, v + k), std::sort_heap(v, v + k); });
            fila("radix", [](int* v, std::ptrdiff_t k) {
                static std::vector<std::uint32_t> a;
                a.assign(v, v + k);
                radix(a);
                std::copy(a.begin(), a.end(), v);
            });
        }
}
