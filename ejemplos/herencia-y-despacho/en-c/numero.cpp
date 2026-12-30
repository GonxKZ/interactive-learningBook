#include "nodo.hpp"
#include <cstdio>

// region: numero
struct Numero : Nodo {
    double n = 2;
    double valor() const override { return n; }
    void escribir() const override { std::printf("%g\n", n); }
};
// endregion

int main() {
    Numero dos;
    std::printf("mide %zu bytes y vale %g\n", sizeof dos, calcular(&dos));
}
