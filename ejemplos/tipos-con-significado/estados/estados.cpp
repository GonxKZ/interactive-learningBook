#include <print>
#include <string>
#include <variant>

struct SinCargar {};
struct Cargando { int porcentaje; };
struct Listo {};
struct Fallido { std::string motivo; };

using Nivel = std::variant<SinCargar, Cargando, Listo, Fallido>;

struct Pintar {
    void operator()(const SinCargar&) const { std::println("pulsa para cargar"); }
    void operator()(const Cargando& c) const { std::println("cargando, {} %", c.porcentaje); }
    void operator()(const Listo&) const { std::println("listo"); }
    void operator()(const Fallido& f) const { std::println("no se pudo cargar: {}", f.motivo); }
};

int main() {
    Nivel nivel;
    std::visit(Pintar{}, nivel);
    nivel = Cargando{40};
    std::visit(Pintar{}, nivel);
    nivel = Fallido{"no hay archivo"};
    std::visit(Pintar{}, nivel);
}
