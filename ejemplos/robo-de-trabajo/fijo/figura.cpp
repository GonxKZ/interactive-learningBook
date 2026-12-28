#include <algorithm>
#include <print>

#include "dibujo.h"

int main() {
    for (int fila = 16; fila < lado; fila += 32) {
        for (int columna = 4; columna < lado; columna += 8) {
            const int n = vueltas(fila, columna);
            std::print("{}", n == tope ? '#' : n > 20 ? '+' : n > 6 ? '-'
                                                                    : ' ');
        }
        std::println();
    }
    long total = 0, mas = 0;
    for (int fila = 0; fila < lado; ++fila) {
        const long suya = pinta(fila, 0, lado);
        total += suya;
        mas = std::max(mas, suya);
    }
    std::println("vueltas {}, la fila que más {}", total, mas);
}
