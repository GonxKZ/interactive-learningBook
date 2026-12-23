#include "medir.hpp"
#include <memory>
#include <print>
#include <string>
#include <utility>
#include <variant>

struct Suma;
struct Producto;
using Nodo =
    std::variant<long, std::unique_ptr<Suma>, std::unique_ptr<Producto>>;
struct Suma { Nodo a, b; };
struct Producto { Nodo a, b; };

long valor(Nodo const& nodo);
struct Valor {
    long operator()(long n) const { return n; }
    long operator()(std::unique_ptr<Suma> const& s) const {
        return valor(s->a) + valor(s->b);
    }
    long operator()(std::unique_ptr<Producto> const& p) const {
        return valor(p->a) * valor(p->b);
    }
};
long valor(Nodo const& nodo) { return std::visit(Valor{}, nodo); }

std::string texto(Nodo const& nodo);
struct Texto {
    std::string operator()(long n) const { return std::to_string(n); }
    std::string operator()(std::unique_ptr<Suma> const& s) const {
        return "(" + texto(s->a) + " + " + texto(s->b) + ")";
    }
    std::string operator()(std::unique_ptr<Producto> const& p) const {
        return texto(p->a) + " * " + texto(p->b);
    }
};
std::string texto(Nodo const& nodo) { return std::visit(Texto{}, nodo); }

struct Fabrica {
    Nodo numero() { return 1; }
    Nodo suma(Nodo a, Nodo b) {
        return std::make_unique<Suma>(std::move(a), std::move(b));
    }
    Nodo producto(Nodo a, Nodo b) {
        return std::make_unique<Producto>(std::move(a), std::move(b));
    }
};
int main() { medir("variant", Fabrica{}, valor); }
