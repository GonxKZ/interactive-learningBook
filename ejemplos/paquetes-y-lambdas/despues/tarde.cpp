#include <functional>
#include <print>

int main() {
    std::function<double(double)> sumar;
    {
        double tope = 10, total = 0;
        sumar = [tope, &total](double x) {
            if (x > tope) total += x;
            return total;
        };
        std::println("con 12, devuelve {}", sumar(12));
    }
    std::println("con 15, devuelve {}", sumar(15));
}
