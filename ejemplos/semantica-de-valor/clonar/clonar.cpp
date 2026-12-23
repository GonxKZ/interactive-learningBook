#include <memory>
#include <numbers>
#include <print>
#include <vector>

// region: figuras
struct Figura {
    virtual double area() const = 0;
    virtual std::unique_ptr<Figura> clonar() const = 0;
    virtual ~Figura() = default;
};

struct Circulo : Figura {
    double radio;
    explicit Circulo(double r) : radio{r} {}
    double area() const override { return std::numbers::pi * radio * radio; }
    std::unique_ptr<Figura> clonar() const override { return std::make_unique<Circulo>(*this); }
};

struct Cuadrado : Figura {
    double lado;
    explicit Cuadrado(double l) : lado{l} {}
    double area() const override { return lado * lado; }
    std::unique_ptr<Figura> clonar() const override { return std::make_unique<Cuadrado>(*this); }
};
// endregion

int main() {
    // region: copiar
    std::vector<std::unique_ptr<Figura>> dibujo;
    dibujo.push_back(std::make_unique<Circulo>(10));
    dibujo.push_back(std::make_unique<Cuadrado>(4));

    std::vector<std::unique_ptr<Figura>> copia;
    for (const auto& figura : dibujo) copia.push_back(figura->clonar());
    dibujo.clear();
    for (const auto& figura : copia) std::println("área {:.1f}", figura->area());
    // endregion
}
