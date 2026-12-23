#include <print>
#include <variant>
#include <vector>

struct Circulo { double radio; };
struct Rectangulo { double ancho, alto; };
struct Triangulo { double base, altura; };
using Figura = std::variant<Circulo, Rectangulo, Triangulo>;

struct Area {
    double operator()(Circulo c) const { return 3.14 * c.radio * c.radio; }
    double operator()(Rectangulo r) const { return r.ancho * r.alto; }
#ifndef FALTA
    double operator()(Triangulo t) const { return t.base * t.altura / 2; }
#endif
};

int main() {
    std::vector<Figura> v{Circulo{1}, Rectangulo{2, 3}, Triangulo{4, 1}};
    for (Figura const& f : v)
        std::println("{} {}", f.index(), std::visit(Area{}, f));
    std::println("{} bytes cada una", sizeof(Figura));
}
