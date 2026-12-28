#include <print>
#include <string>
#include <variant>

struct Fecha {
    int dia, mes;
};

struct Abierto {};
struct Pagado {
    Fecha el;
};
struct Enviado {
    Fecha pagado_el;
    std::string seguimiento;
};
using Pedido = std::variant<Abierto, Pagado, Enviado>;

Pedido pagar(Abierto, Fecha hoy) {
    return Pagado{hoy};
}
Pedido enviar(Pagado p, std::string seguimiento) {
    return Enviado{p.el, std::move(seguimiento)};
}

int main() {
    Pedido p = Abierto{};
    if (auto a = std::get_if<Abierto>(&p)) p = pagar(*a, {23, 12});
    if (auto a = std::get_if<Pagado>(&p)) p = enviar(*a, "ES-4471");
    std::println("{}", std::get<Enviado>(p).seguimiento);
}
