#include "medir.hpp"
#include <memory>
#include <print>
#include <string>
#include <utility>

struct Nodo {
    virtual ~Nodo() = default;
    virtual long valor() const = 0;
    virtual std::string texto() const = 0;
};
using Hijo = std::unique_ptr<Nodo>;

struct Numero : Nodo {
    explicit Numero(long n) : n{n} {}
    long valor() const override { return n; }
    std::string texto() const override { return std::to_string(n); }
    long n;
};
struct Suma : Nodo {
    Suma(Hijo a, Hijo b) : a{std::move(a)}, b{std::move(b)} {}
    long valor() const override { return a->valor() + b->valor(); }
    std::string texto() const override {
        return "(" + a->texto() + " + " + b->texto() + ")";
    }
    Hijo a, b;
};
struct Producto : Nodo {
    Producto(Hijo a, Hijo b) : a{std::move(a)}, b{std::move(b)} {}
    long valor() const override { return a->valor() * b->valor(); }
    std::string texto() const override {
        return a->texto() + " * " + b->texto();
    }
    Hijo a, b;
};

struct Fabrica {
    Hijo numero() { return std::make_unique<Numero>(1); }
    Hijo suma(Hijo a, Hijo b) {
        return std::make_unique<Suma>(std::move(a), std::move(b));
    }
    Hijo producto(Hijo a, Hijo b) {
        return std::make_unique<Producto>(std::move(a), std::move(b));
    }
};
int main() {
    medir("virtual", Fabrica{}, [](Hijo const& n) { return n->valor(); });
}
