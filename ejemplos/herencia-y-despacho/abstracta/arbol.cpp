#include <cstdio>
#include <memory>
#include <utility>

// region: base
struct Nodo {
    virtual double valor() const = 0;
    virtual void escribir() const = 0;
    virtual ~Nodo() = default;
};
// endregion

// region: hojas
struct Numero : Nodo {
    double n;
    explicit Numero(double n) : n(n) {}
    double valor() const override { return n; }
    void escribir() const override { std::printf("%g", n); }
};

struct Variable : Nodo {
    char nombre;
    const double* donde;
    Variable(char nombre, const double& donde) : nombre(nombre), donde(&donde) {}
    double valor() const override { return *donde; }
    void escribir() const override { std::putchar(nombre); }
};
// endregion

// region: ramas
struct Binario : Nodo {
    std::unique_ptr<Nodo> a, b;
    Binario(std::unique_ptr<Nodo> a, std::unique_ptr<Nodo> b) : a(std::move(a)), b(std::move(b)) {}
    void escribir() const override = 0;
};

void Binario::escribir() const {
    a->escribir();
    std::putchar(' ');
    b->escribir();
    std::putchar(' ');
}

struct Suma : Binario {
    using Binario::Binario;
    double valor() const override { return a->valor() + b->valor(); }
    void escribir() const override { Binario::escribir(); std::putchar('+'); }
};

struct Producto : Binario {
    using Binario::Binario;
    double valor() const override { return a->valor() * b->valor(); }
    void escribir() const override { Binario::escribir(); std::putchar('*'); }
};
// endregion

int main() {
    // region: usar
    double x = 10, v = 4;
    auto expresion = std::make_unique<Suma>(
        std::make_unique<Variable>('x', x),
        std::make_unique<Producto>(std::make_unique<Variable>('v', v), std::make_unique<Numero>(0.5)));

    expresion->escribir();
    std::printf(" vale %g\n", expresion->valor());
    x = 100;
    std::printf("y ahora, %g\n", expresion->valor());
    // endregion
#ifdef SUELTO
    Binario suelto(nullptr, nullptr);
#endif
}
