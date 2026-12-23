#include <print>
#include <string>
#include <tuple>

struct Alumno { std::string nombre; int nota; };

Alumno mejor() { return {"Ada", 9}; }
std::tuple<int, double, char> medida() { return {3, 2.5, 'm'}; }

int main() {
    auto [nombre, nota] = mejor();
    auto [veces, largo, unidad] = medida();
    int dia[3]{24, 12, 2026};
    auto [numero, mes, anio] = dia;
    std::println("{} {} | {} {} {} | {}/{}/{}",
                 nombre, nota, veces, largo, unidad, numero, mes, anio);
}
