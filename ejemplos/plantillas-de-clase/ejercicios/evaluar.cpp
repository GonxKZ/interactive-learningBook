#include <expected>
#include <map>
#include <memory>
#include <print>
#include <string>
#include <variant>

struct Nodo;
using Hijo = std::unique_ptr<Nodo>;
struct Numero { double valor; };
struct Variable { std::string nombre; };
struct Operacion { char signo; Hijo izquierda, derecha; };
struct Nodo { std::variant<Numero, Variable, Operacion> que; };

template <typename T>
Hijo nodo(T que) { return std::make_unique<Nodo>(std::move(que)); }

using Resultado = std::expected<double, std::string>;

struct Evaluar {
    std::map<std::string, double> const& valores;

    Resultado operator()(Numero const& n) const { return n.valor; }
    Resultado operator()(Variable const& v) const {
        auto sitio = valores.find(v.nombre);
        if (sitio == valores.end()) return std::unexpected("no sé cuánto vale " + v.nombre);
        return sitio->second;
    }
    Resultado operator()(Operacion const& o) const {
        Resultado a = std::visit(*this, o.izquierda->que);
        if (!a) return a;
        Resultado b = std::visit(*this, o.derecha->que);
        if (!b) return b;
        if (o.signo == '/' && *b == 0) return std::unexpected("división entre cero");
        switch (o.signo) {
            case '+': return *a + *b;
            case '*': return *a * *b;
            case '/': return *a / *b;
            default: return std::unexpected(std::string("no conozco ") + o.signo);
        }
    }
};

int main() {
    Hijo cuenta = nodo(Operacion{'/', nodo(Numero{6}), nodo(Variable{"x"})});
    for (std::map<std::string, double> const& valores :
         {std::map<std::string, double>{{"x", 4}}, {{"x", 0}}, {}}) {
        Resultado r = std::visit(Evaluar{valores}, cuenta->que);
        if (r) std::println("{}", *r);
        else std::println("{}", r.error());
    }
}
