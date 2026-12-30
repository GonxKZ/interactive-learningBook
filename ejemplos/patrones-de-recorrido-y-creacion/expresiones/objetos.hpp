// Cada trozo de la expresión es un objeto que se sabe evaluar.
#pragma once
#include <memory>
#include <span>

using Variables = std::span<const double>;

inline double opera(char signo, double a, double b) {
    return signo == '+' ? a + b : signo == '-' ? a - b : a * b;
}

// region: nodos
struct Nodo {
    virtual ~Nodo() = default;
    virtual double evalua(Variables v) const = 0;
};

struct Numero : Nodo {
    explicit Numero(double n) : valor{n} {}
    double evalua(Variables) const override { return valor; }
    double valor;
};

struct Variable : Nodo {
    explicit Variable(int c) : cual{c} {}
    double evalua(Variables v) const override { return v[cual]; }
    int cual;
};

struct Binaria : Nodo {
    Binaria(char s, std::unique_ptr<Nodo> x, std::unique_ptr<Nodo> y)
        : signo{s}, a{std::move(x)}, b{std::move(y)} {}
    double evalua(Variables v) const override {
        return opera(signo, a->evalua(v), b->evalua(v));
    }
    char signo;
    std::unique_ptr<Nodo> a, b;
};
// endregion
