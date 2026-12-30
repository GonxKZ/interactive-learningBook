#include <print>

int main() {
    double tope = 10, total = 0;
    // Lo que va entre los corchetes, y detrás de los parámetros, se da con `-D`.
    auto sumar = CORCHETES(double x) DETRAS {
        if (x > tope) total += x;
        return total;
    };

    std::println("ocupa {} bytes", sizeof sumar);
    std::println("con 12, devuelve {}, y fuera hay {}", sumar(12), total);
    std::println("con 3, devuelve {}, y fuera hay {}", sumar(3), total);
    tope = 20;
    std::println("con 15, devuelve {}, y fuera hay {}", sumar(15), total);
}
