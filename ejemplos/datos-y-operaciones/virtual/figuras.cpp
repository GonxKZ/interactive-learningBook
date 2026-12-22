#include <cstdio>

// region: clases
struct Figura {
    virtual double area() const = 0;
};

struct Circulo : Figura {
    double radio;
    explicit Circulo(double r) : radio{r} {}
    double area() const override { return 3.14159265358979 * radio * radio; }
};
// endregion

int main() {
    Circulo c{1.0};
    const Figura *f = &c;
    std::printf("área %.2f, ocupa %zu bytes\n", f->area(), sizeof c);
}
