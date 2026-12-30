#include "suelta.hpp"
#include <print>

int main() {
    Fraccion harina{3, 4};
    std::println("en total, {} g", gramos(harina));
    for (int dia = 1; dia <= 2; ++dia) {
        Fraccion racion = harina;
        repartir(racion, confirmados(dia));
        std::println("día {}, para cada uno {} g", dia, gramos(racion));
    }
}
