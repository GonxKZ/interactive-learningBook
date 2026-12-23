#include "estadistica.hpp"
#include "lo-mismo.hpp"
#include <algorithm>
#include <cstdio>
#include <vector>

void resumir(char nombre, std::vector<double> x) {
    auto [m0, m1] = de_la_media(x);
    auto [c0, c1] = de_la_mediana(x);
    std::ranges::sort(x);
    std::printf("%c %7.1f %8.1f %7.1f   %5.1f a %6.1f  %5.1f a %5.1f\n",
                nombre, x[0], (x[14] + x[15]) / 2, (m0 + m1) / 2, m0, m1,
                c0, c1);
}

// region: muestras
int main() {
    fijar();
    std::vector<double> a, b;
    for (int i = 0; i < 30; i++) {
        a.push_back(medir());
        b.push_back(medir());
    }
    // endregion
    std::puts("    menor  mediana   media   95 % de la media  de la mediana");
    resumir('A', a);
    resumir('B', b);
    std::puts("pareja      A      B");
    for (int i = 0; i < 30; i++)
        std::printf("%6d %6.1f %6.1f\n", i + 1, a[i], b[i]);
}
