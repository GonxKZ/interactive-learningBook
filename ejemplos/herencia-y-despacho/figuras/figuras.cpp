#include <cstdio>
#include <memory>
#include <vector>

// region: figuras
struct Figura {
    virtual double area() const = 0;
    virtual ~Figura() = default;
};

class Rectangulo final : public Figura {
public:
    Rectangulo(double ancho, double alto) : ancho_(ancho), alto_(alto) {}
    double area() const override { return ancho_ * alto_; }
    Rectangulo con_ancho(double ancho) const { return {ancho, alto_}; }

private:
    double ancho_, alto_;
};

class Cuadrado final : public Figura {
public:
    explicit Cuadrado(double lado) : lado_(lado) {}
    double area() const override { return lado_ * lado_; }
    Rectangulo con_ancho(double ancho) const { return {ancho, lado_}; }

private:
    double lado_;
};
// endregion

int main() {
    // region: usar
    std::vector<std::unique_ptr<Figura>> figuras;
    figuras.push_back(std::make_unique<Cuadrado>(3));
    figuras.push_back(std::make_unique<Rectangulo>(Cuadrado(3).con_ancho(6)));
    for (const auto& figura : figuras) std::printf("%g\n", figura->area());
    // endregion
}
