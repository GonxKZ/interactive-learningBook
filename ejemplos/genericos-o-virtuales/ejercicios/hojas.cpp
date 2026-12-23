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

int hojas(Nodo const& nodo);
struct Hojas {
    int operator()(long) const { return 1; }
    int operator()(auto const& rama) const {
        return hojas(rama->a) + hojas(rama->b);
    }
};
int hojas(Nodo const& nodo) { return std::visit(Hojas{}, nodo); }

int main() {
    Nodo suma = std::make_unique<Suma>(3, 4);
    Nodo arbol = std::make_unique<Producto>(2, std::move(suma));
    std::println("{} tiene {} hojas", texto(arbol), hojas(arbol));
}
