#include <print>

struct Punto { int x, y; };

int fuera;
Punto origen;

int main() {
    static int dentro;
    Punto vacio{};
    std::println("{} {} {}", fuera, origen.x, origen.y);
    std::println("{} {} {}", dentro, vacio.x, vacio.y);
}
