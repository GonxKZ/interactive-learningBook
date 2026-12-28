#include "medir.hpp"
#include <cstdio>
#include <vector>

// region: por-tipos
struct Circulo {
    double radio;
    double area() const { return 3.141592653589793 * radio * radio; }
};

struct Rectangulo {
    double base, altura;
    double area() const { return base * altura; }
};

struct Formas {
    std::vector<Circulo> circulos;
    std::vector<Rectangulo> rectangulos;
};

[[gnu::noinline]] double suma_de_areas(const Formas& formas) {
    double suma = 0;
    for (const auto& c : formas.circulos) suma += c.area();
    for (const auto& r : formas.rectangulos) suma += r.area();
    return suma;
}
// endregion

int main() {
    fijar();
    const Formas mitad{std::vector<Circulo>(32768, {1.0}), std::vector<Rectangulo>(32768, {2.0, 3.0})};
    std::printf(" 50 %% de círculos: %4.1f ciclos por forma\n", por_vuelta(65536, [&] { return suma_de_areas(mitad); }));
}
