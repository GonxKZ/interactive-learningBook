#include <algorithm>
#include <ctime>
#include <print>
#include <random>
#include <vector>

#include "equipo.h"

using Numeros = std::vector<int>;
constexpr std::size_t n = 1 << 17;

void mezcla(int* a, std::size_t medio, std::size_t largo, int* otro) {
    std::merge(a, a + medio, a + medio, a + largo, otro);
    std::copy(otro, otro + largo, a);
}

void en_serie(int* a, std::size_t largo, int* otro) {
    if (largo < 2) return;
    const std::size_t medio = largo / 2;
    en_serie(a, medio, otro);
    en_serie(a + medio, largo - medio, otro + medio);
    mezcla(a, medio, largo, otro);
}

// region: a-la-vez
void a_la_vez(Equipo<>& e, int* a, std::size_t largo, int* otro,
              std::size_t umbral) {
    if (largo <= umbral || largo < 2) return en_serie(a, largo, otro);
    const std::size_t medio = largo / 2;
    e.las_dos(
        [&] { a_la_vez(e, a, medio, otro, umbral); },
        [&] {
            a_la_vez(e, a + medio, largo - medio, otro + medio, umbral);
        });
    mezcla(a, medio, largo, otro);
}
// endregion

double cpu_ms() {
    timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return static_cast<double>(t.tv_sec) * 1e3
         + static_cast<double>(t.tv_nsec) / 1e6;
}

// Los pasos seguidos que quedan con ese umbral, contando n por mezcla.
double profundidad(std::size_t largo, std::size_t umbral) {
    if (largo < 2) return 1;
    const double mitad = profundidad(largo / 2, umbral);
    return (largo <= umbral ? 2 * mitad : mitad)
         + static_cast<double>(largo);
}

int main() {
    std::mt19937 azar(7);
    Numeros original(n);
    for (int& x : original) x = static_cast<int>(azar());
    auto tarda = [&](auto ordena) {
        Numeros a = original, otro(n);
        const double antes = cpu_ms();
        ordena(a.data(), otro.data());
        const double tardo = cpu_ms() - antes;
        if (!std::ranges::is_sorted(a)) std::abort();
        return tardo;
    };

    std::println("{:>8}{:>9}{:>14}{:>14}", "umbral", "tareas",
                 "con 1 cuesta", "paralelismo");
    Equipo<> e(1);
    for (std::size_t umbral : {1, 16, 256, 4096, 32768}) {
        std::vector<double> veces;
        for (int vez = 0; vez < 101; ++vez) {
            const double serie = tarda(
                [](int* a, int* otro) { en_serie(a, n, otro); });
            veces.push_back(tarda([&](int* a, int* otro) {
                                a_la_vez(e, a, n, otro, umbral);
                            })
                            / serie);
        }
        std::ranges::nth_element(veces, veces.begin() + 50);
        std::println("{:>8}{:>9}{:>14.2f}{:>14.1f}", umbral,
                     n / umbral - 1, veces[50],
                     profundidad(n, n) / profundidad(n, umbral));
    }
}
