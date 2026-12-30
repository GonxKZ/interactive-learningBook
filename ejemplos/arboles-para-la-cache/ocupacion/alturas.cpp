#include <cmath>
#include <cstdio>

// Con páginas de 60 a 120 claves, las que caben como mínimo y como máximo en un árbol de cada altura.
int main() {
    std::puts("pisos        menos claves          más claves   en un árbol binario");
    double menos_hojas = 1, mas_hojas = 1;
    for (int h = 1; h <= 5; ++h) {
        const double menos = 2 * menos_hojas - 1, mas = mas_hojas * 121 - 1;
        std::printf("%5d %19.0f %19.0f   %4.1f pisos\n", h, menos, mas, std::log2(mas + 1));
        menos_hojas *= 61;
        mas_hojas *= 121;
    }
}
