#include <algorithm>
#include <print>
#include <vector>

int main() {
    double tope = 10, total = 0;
    // Lo que va entre los corchetes, y detrás de los parámetros, se da con `-D`.
    auto sumar = CORCHETES(double x) DETRAS {
        if (x > tope) total += x;
        return total;
    };

    std::vector numeros{12.0, 3.0, 15.0};
    auto usada = std::for_each(numeros.begin(), numeros.end(), sumar);

    std::println("sumar va por {}", sumar(0));
    std::println("la que ha usado for_each va por {}", usada(0));
}
