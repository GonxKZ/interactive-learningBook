#include <memory>
#include <print>
#include <string>
#include <variant>

struct Nodo;
using Hijo = std::unique_ptr<Nodo>;

struct Numero { double valor; };
struct Variable { std::string nombre; };
struct Operacion { char signo; Hijo izquierda, derecha; };

struct Nodo {
    std::variant<Numero, Variable, Operacion> que;
};

template <typename T>
Hijo nodo(T que) { return std::make_unique<Nodo>(std::move(que)); }

struct Escribir {
    std::string operator()(Numero const& n) const { return std::format("{}", n.valor); }
    std::string operator()(Variable const& v) const { return v.nombre; }
    std::string operator()(Operacion const& o) const {
        return std::format("({} {} {})", std::visit(*this, o.izquierda->que), o.signo,
                           std::visit(*this, o.derecha->que));
    }
};

int main() {
    Hijo suma = nodo(Operacion{'+', nodo(Variable{"x"}), nodo(Numero{1})});
    Hijo todo = nodo(Operacion{'*', nodo(Numero{2}), std::move(suma)});
    std::println("{}", std::visit(Escribir{}, todo->que));
    std::println("cada nodo, {} bytes", sizeof(Nodo));
}
