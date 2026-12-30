#include <print>

#include "vectores.hpp"

using plantillas::Vec;

int main() {
    Vec a(4), b(4), c(4), d(4), y(4);
    for (std::size_t i = 0; i < 4; ++i)
        a[i] = 1, b[i] = 2, c[i] = 5, d[i] = 2;
    // region: guarda
    auto cuenta = (a + b) / (c - d);
    y = cuenta;
    // endregion
    std::println("{}", y[0]);
}
