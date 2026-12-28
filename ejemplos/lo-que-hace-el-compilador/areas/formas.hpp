#pragma once

// region: formas
struct Forma {
    virtual ~Forma() = default;
    virtual double area() const = 0;
};

struct Circulo : Forma {
    double radio;
    explicit Circulo(double r) : radio{r} {}
    double area() const override;
};

struct Rectangulo : Forma {
    double base, altura;
    Rectangulo(double b, double h) : base{b}, altura{h} {}
    double area() const override;
};
// endregion
