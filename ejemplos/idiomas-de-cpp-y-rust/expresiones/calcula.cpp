#include <cstdio>
#include <cstdlib>
#include <cstring>

#include "contar.hpp"
#include "vectores.hpp"

using namespace VERSION;

// region: calcula
[[gnu::noinline]] void calcula(Vec& y, const Vec& a, const Vec& b,
                               const Vec& c, const Vec& d) {
#ifdef A_MANO
    for (std::size_t i = 0; i < y.largo(); ++i)
        y[i] = (a[i] + b[i]) / (c[i] - d[i]);
#else
    y = (a + b) / (c - d);
#endif
}
// endregion

int main(int, char** argv) {
    const std::size_t n = std::strtoul(argv[1], nullptr, 10);
    const int vueltas = std::strcmp(argv[2], "todo") == 0 ? 10 : 0;
    Vec y(n), a(n), b(n), c(n), d(n);
    for (std::size_t i = 0; i < n; ++i) {
        const double x = static_cast<double>(i % 1000);
        a[i] = x, b[i] = 2, c[i] = x + 3, d[i] = 1;
    }
    const long antes = peticiones;
    for (int v = 0; v < vueltas; ++v) calcula(y, a, b, c, d);
    double suma = 0;
    for (std::size_t i = 0; i < n; ++i) suma += y[i];
    std::printf("%ld %.0f\n", peticiones - antes, suma);
}
