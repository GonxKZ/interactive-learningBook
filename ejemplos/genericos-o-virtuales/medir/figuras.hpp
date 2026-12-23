#pragma once
#include <memory>
#include <variant>
#include <vector>

namespace con_virtual {
struct Figura {
    virtual ~Figura() = default;
    virtual double area() const = 0;
};
struct Circulo : Figura {
    explicit Circulo(double r) : radio{r} {}
    double area() const override { return 3.14 * radio * radio; }
    double radio;
};
struct Rectangulo : Figura {
    Rectangulo(double a, double b) : ancho{a}, alto{b} {}
    double area() const override { return ancho * alto; }
    double ancho, alto;
};
struct Triangulo : Figura {
    Triangulo(double b, double a) : base{b}, altura{a} {}
    double area() const override { return base * altura / 2; }
    double base, altura;
};
using Lista = std::vector<std::unique_ptr<Figura>>;
double sumar(Lista const& figuras);
}

struct Circulo {
    double radio;
    double area() const { return 3.14 * radio * radio; }
};
struct Rectangulo {
    double ancho, alto;
    double area() const { return ancho * alto; }
};
struct Triangulo {
    double base, altura;
    double area() const { return base * altura / 2; }
};

namespace con_variant {
using Figura = std::variant<Circulo, Rectangulo, Triangulo>;
using Lista = std::vector<Figura>;
double sumar(Lista const& figuras);
}

namespace con_plantilla {
struct Lista {
    std::vector<Circulo> circulos;
    std::vector<Rectangulo> rectangulos;
    std::vector<Triangulo> triangulos;
};
double sumar(Lista const& figuras);
}
