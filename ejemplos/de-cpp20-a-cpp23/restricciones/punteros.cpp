#include <functional>
#include <print>

// region: punteros
struct Punto {
    int x = 0;
    int corriente(int mas) const { return x + mas; }
    int explicita(this const Punto &yo, int mas) { return yo.x + mas; }
};

int main() {
    Punto p{5};
    int (Punto::*uno)(int) const = &Punto::corriente;
    int (*otro)(const Punto &, int) = &Punto::explicita;

    std::println("{} {}", (p.*uno)(1), otro(p, 1));
    std::println("{} {}", std::invoke(uno, p, 1), std::invoke(otro, p, 1));
    std::println("ocupan {} y {} bytes", sizeof uno, sizeof otro);
}
// endregion
