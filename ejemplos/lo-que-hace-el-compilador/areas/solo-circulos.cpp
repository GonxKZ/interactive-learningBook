#include "suma.hpp"
#include <cstdio>

int main() {
    Formas formas;
    for (int i = 1; i <= 4; ++i) formas.push_back(std::make_unique<Circulo>(i));
    std::printf("%.2f\n", suma_de_areas(formas));
}
