#include "fraccion.hpp"
#include <print>

int confirmados(int dia) { return dia == 1 ? 3 : 0; }

int main() {
    Fraccion harina{3, 4};
    std::println("en total, {} g", harina.de(1000));
    for (int dia = 1; dia <= 2; ++dia) {
        Fraccion racion = harina;
        racion.repartir(confirmados(dia));
        std::println("día {}, para cada uno {} g", dia, racion.de(1000));
    }
}
