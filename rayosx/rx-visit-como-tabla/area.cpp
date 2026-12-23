#include <variant>

struct Circulo { double radio; };
struct Cuadrado { double lado; };
struct Rectangulo { double ancho, alto; };
struct Triangulo { double base, altura; };

using Figura = std::variant<Circulo, Cuadrado, Rectangulo, Triangulo>;

struct Area {
    double operator()(Circulo c) const { return 3.0 * c.radio * c.radio; }
    double operator()(Cuadrado c) const { return c.lado * c.lado; }
    double operator()(Rectangulo r) const { return r.ancho * r.alto; }
    double operator()(Triangulo t) const { return t.base * t.altura / 2; }
};

double area(Figura const& figura) { return std::visit(Area{}, figura); }
