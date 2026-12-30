#include <print>

int main() {
    double tope = 10, total = 0;
    auto sumar = CORCHETES(double x) DETRAS {
        if (x > tope) total += x;
        return total;
    };
    auto otra = sumar;

    std::println("sumar(12) devuelve {}, y fuera hay {}", sumar(12), total);
    std::println("otra(15) devuelve {}, y fuera hay {}", otra(15), total);
}
