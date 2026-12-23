#include <print>

struct Figura {
    double doble(this auto const& yo) { return 2 * yo.area(); }
};

struct Cuadrado : Figura {
    explicit Cuadrado(double l) : lado{l} {}
    double area() const { return lado * lado; }
    double lado;
};

#ifdef POR_LA_BASE
double pedir(Figura const& f) { return f.doble(); }
#endif

int main() {
    Cuadrado c{3};
    std::println("{} en {} bytes", c.doble(), sizeof c);
}
