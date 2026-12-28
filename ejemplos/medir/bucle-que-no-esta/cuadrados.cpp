#include "medir.hpp"
#include <algorithm>
#include <cstdint>
#include <cstdio>

// region: sin
std::uint64_t sin_usar(std::uint64_t n) {
    std::uint64_t antes = ciclos();
    std::uint64_t suma = 0;
    for (std::uint64_t i = 0; i < n; i++) suma += i * i;
    return ciclos() - antes;
}
// endregion

// region: con
std::uint64_t usando(std::uint64_t n) {
    std::uint64_t antes = ciclos();
    std::uint64_t suma = 0;
    for (std::uint64_t i = 0; i < n; i++) suma += i * i;
    usar(suma);
    return ciclos() - antes;
}
// endregion

// region: dentro
std::uint64_t usando_cada_vez(std::uint64_t n) {
    std::uint64_t antes = ciclos();
    std::uint64_t suma = 0;
    for (std::uint64_t i = 0; i < n; i++) {
        suma += i * i;
        usar(suma);
    }
    return ciclos() - antes;
}
// endregion

template <class Banco>
void probar(const char* nombre, Banco banco) {
    std::printf("%-16s", nombre);
    for (volatile std::uint64_t n : {1'000, 10'000, 100'000}) {
        std::uint64_t mejor = UINT64_MAX;
        for (int vez = 0; vez < 2000; vez++) mejor = std::min(mejor, banco(n));
        std::printf(" %9lu", mejor);
    }
    std::puts("");
}

int main() {
    fijar();
    std::printf("%-16s %9d %9d %9d\n", "vueltas", 1'000, 10'000, 100'000);
    probar("sin usar", sin_usar);
    probar("usando la suma", usando);
    probar("en cada vuelta", usando_cada_vez);
}
