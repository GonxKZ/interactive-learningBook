#include "nodo.hpp"
#include <cstdio>

int main(int cuantos, char**) {
    std::printf("%g\n", calcular(*leer(cuantos)));
}
