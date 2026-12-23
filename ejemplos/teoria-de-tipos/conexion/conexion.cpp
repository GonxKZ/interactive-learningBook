#include <optional>
#include <print>
#include <string>
#include <variant>

enum class Fallo { sin_red, rechazada, tarda };

struct Con_campos {
    bool conectando = false;
    bool conectada = false;
    std::optional<Fallo> fallo;
};

struct Parada {};
struct Conectando {};
struct Conectada {};
struct Fallida {
    Fallo por;
};
using Conexion = std::variant<Parada, Conectando, Conectada, Fallida>;

std::string describir(Conexion const& c) {
    struct Ver {
        std::string operator()(Parada) { return "parada"; }
        std::string operator()(Conectando) { return "conectando"; }
        std::string operator()(Conectada) { return "conectada"; }
        std::string operator()(Fallida f) { return "falló: " + std::to_string(int(f.por)); }
    };
    return std::visit(Ver{}, c);
}

int main() {
    Con_campos imposible{true, true, Fallo::sin_red};
    std::println("{} {} {}", imposible.conectando, imposible.conectada, imposible.fallo.has_value());
    for (Conexion c : {Conexion{Conectando{}}, Conexion{Fallida{Fallo::tarda}}})
        std::println("{}", describir(c));
}
