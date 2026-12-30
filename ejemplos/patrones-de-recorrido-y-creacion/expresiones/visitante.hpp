// Los nodos no saben evaluarse. Solo dicen de qué clase son.
#pragma once
#include <format>
#include <string>
#include "objetos.hpp"

namespace visitado {
struct Numero;
struct Variable;
struct Binaria;

// region: visitante
struct Visitante {
    virtual ~Visitante() = default;
    virtual void visita(const Numero& n) = 0;
    virtual void visita(const Variable& n) = 0;
    virtual void visita(const Binaria& n) = 0;
};

struct Nodo {
    virtual ~Nodo() = default;
    virtual void acepta(Visitante& quien) const = 0;
};
// endregion

// region: nodos
struct Numero : Nodo {
    explicit Numero(double n) : valor{n} {}
    void acepta(Visitante& quien) const override { quien.visita(*this); }
    double valor;
};
// endregion
struct Variable : Nodo {
    explicit Variable(int c) : cual{c} {}
    void acepta(Visitante& quien) const override { quien.visita(*this); }
    int cual;
};
struct Binaria : Nodo {
    Binaria(char s, std::unique_ptr<Nodo> x, std::unique_ptr<Nodo> y)
        : signo{s}, a{std::move(x)}, b{std::move(y)} {}
    void acepta(Visitante& quien) const override { quien.visita(*this); }
    char signo;
    std::unique_ptr<Nodo> a, b;
};

// region: evalua
struct Evalua : Visitante {
    explicit Evalua(Variables v) : variables{v} {}
    void visita(const Numero& n) override { valor = n.valor; }
    void visita(const Variable& n) override { valor = variables[n.cual]; }
    void visita(const Binaria& n) override {
        n.a->acepta(*this);
        const double a = valor;
        n.b->acepta(*this);
        valor = opera(n.signo, a, valor);
    }
    Variables variables;
    double valor = 0;
};
// endregion

// region: escribe
struct Escribe : Visitante {
    void visita(const Numero& n) override {
        texto += std::format("{}", n.valor);
    }
    void visita(const Variable& n) override { texto += "xyz"[n.cual]; }
    void visita(const Binaria& n) override {
        texto += '(';
        n.a->acepta(*this);
        texto += std::format(" {} ", n.signo);
        n.b->acepta(*this);
        texto += ')';
    }
    std::string texto;
};
// endregion
}  // namespace visitado
