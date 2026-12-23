#include <algorithm>
#include <compare>
#include <format>
#include <iostream>
#include <source_location>
#include <span>
#include <string>
#include <thread>
#include <vector>

// region: tipos
enum class Turno { manana, tarde, noche };

struct Cita {
    int dia;
    Turno turno;
    std::string con;
    auto operator<=>(const Cita &) const = default;  // las seis comparaciones, campo a campo
};

std::string nombre(Turno turno) {
    switch (turno) {
        using enum Turno;  // aquí dentro, `tarde` en vez de `Turno::tarde`
    case manana: return "mañana";
    case tarde: return "tarde";
    case noche: return "noche";
    }
    return "?";
}
// endregion

// region: span
void apunta(std::string que, std::source_location donde = std::source_location::current()) {
    std::cout << std::format("[{}:{}] {}\n", donde.function_name(), donde.line(), que);
}

int cuantas_por_la(Turno turno, std::span<const Cita> citas) {  // un vector, un array o un trozo
    int cuantas = 0;
    for (const Cita &cita : citas)
        if (cita.turno == turno) [[likely]]
            cuantas++;
    return cuantas;
}
// endregion

// region: usar
int main() {
    std::vector<Cita> citas{{.dia = 4, .turno = Turno::tarde, .con = "Luis"},
                            {.dia = 2, .turno = Turno::noche, .con = "Marta"},
                            {.dia = 4, .turno = Turno::manana, .con = "Ana"}};
    std::ranges::sort(citas);
    for (const Cita &cita : citas) std::cout << std::format("día {:02} {:<8} {}\n", cita.dia, nombre(cita.turno), cita.con);

    int cuantas = 0;
    {
        std::jthread aparte([&] { cuantas = cuantas_por_la(Turno::tarde, std::span(citas).last(2)); });
    }  // el destructor espera a que acabe
    apunta(std::format("{} por la tarde entre las dos últimas", cuantas));
}
// endregion
