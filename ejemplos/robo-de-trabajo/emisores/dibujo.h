#pragma once
#include <complex>
#include <vector>

// region: vueltas
constexpr int lado = 512;
constexpr int tope = 1000;

// Las vueltas que da un punto antes de escaparse.
inline int vueltas(int fila, int columna) {
    const std::complex<double> c{-2.2 + 3.0 * columna / lado,
                                 -1.5 + 3.0 * fila / lado};
    std::complex<double> z = 0;
    int n = 0;
    while (n < tope && z.real() * z.real() + z.imag() * z.imag() < 4) {
        z = {z.real() * z.real() - z.imag() * z.imag() + c.real(),
             2 * z.real() * z.imag() + c.imag()};
        ++n;
    }
    return n;
}
// endregion

inline long pinta(int fila, int desde, int hasta) {
    long total = 0;
    for (int columna = desde; columna < hasta; ++columna)
        total += vueltas(fila, columna);
    return total;
}
