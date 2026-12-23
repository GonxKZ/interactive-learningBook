#include <print>

template <typename D>
struct Figura {
    double doble() const {
        return 2 * static_cast<D const&>(*this).area();
    }

private:
    Figura() = default;
    friend D;
};

struct Cuadrado : Figura<Cuadrado> {
    explicit Cuadrado(double l) : lado{l} {}
    double area() const { return lado * lado; }
    double lado;
};

#ifdef COPIADO
struct Circulo : Figura<Cuadrado> {
    explicit Circulo(double r) : radio{r} {}
    double area() const { return 3.14 * radio * radio; }
    double radio;
};
Circulo circulo{1};
#endif

int main() {
    Cuadrado c{3};
    std::println("{} en {} bytes", c.doble(), sizeof c);
}
