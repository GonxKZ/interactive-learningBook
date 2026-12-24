#include <cmath>
#include <cstdio>
#include <random>

#include "dinic.hpp"

/** `n` personas y `n` turnos. Cada persona puede hacer tres, elegidos al azar. */
Red turnos(int n) {
    std::mt19937 azar(3);
    Red red(2 * n + 2);
    for (int i = 0; i < n; ++i) red.tender(2 * n, i, 1), red.tender(n + i, 2 * n + 1, 1);
    for (int i = 0; i < 3 * n; ++i) red.tender(i % n, n + static_cast<int>(azar() % n), 1);
    return red;
}

int main() {
    std::puts("                              de uno en uno            por niveles");
    std::puts("personas   parejas   recorridos      mirados   recorridos   mirados     √V");
    for (const int n : {100, 1000, 10'000, 100'000}) {
        Red red = turnos(n), otra = red;
        const Cuenta dinic = flujo(red, 2 * n, 2 * n + 1);
        std::printf("%8d  %8d", n, dinic.total);
        if (n <= 10'000) {
            const Cuenta uno = flujo(otra, 2 * n, 2 * n + 1, true);
            if (uno.total != dinic.total) return 1;
            std::printf("  %11d  %11lld", uno.recorridos, uno.mirados);
        } else std::printf("  %11s  %11s", "-", "-");
        std::printf("  %11d  %8lld  %5.0f\n", dinic.recorridos, dinic.mirados, std::sqrt(2.0 * n + 2));
    }
}
