#pragma once
#include <numbers>
#include <print>

// region: figuras
struct Figura {
    double x = 0, y = 0;
    virtual double area() const { return 0; }
    virtual ~Figura() = default;
};

struct Circulo : Figura {
    double radio = 0;
    Circulo(double x, double y, double r) : radio{r} {
        this->x = x;
        this->y = y;
    }
    double area() const override { return std::numbers::pi * radio * radio; }
};
// endregion
