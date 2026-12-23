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

int main() {
    auto num = [](long n) { return std::make_unique<Numero>(n); };
    Producto arbol{num(2), std::make_unique<Suma>(num(3), num(4))};
    std::println("{} = {}", arbol.texto(), arbol.valor());
    std::println("{} {} {} bytes", sizeof(Numero), sizeof(Suma),
                 sizeof(Producto));
}
