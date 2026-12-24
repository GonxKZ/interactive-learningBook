#include <cmath>
#include <cstdint>
#include <print>

constexpr double LEJOS = 1000;
constexpr double PASOS = (1 << 24) - 1;

// region: guardar
// Lo que se guarda en 24 bits de un punto que está a z metros.
std::int64_t guardar(double z, double cerca) {
    const double d = (1 / cerca - 1 / z) / (1 / cerca - 1 / LEJOS);
    return std::llround(d * PASOS);
}
double sacar(double guardado, double cerca) {
    const double d = guardado / PASOS;
    return 1 / (1 / cerca - d * (1 / cerca - 1 / LEJOS));
}
// endregion

int main() {
    std::println("{:26}{:27}{}", "", "cerca a 10 cm", "cerca a 1 m");
    std::println("{:>9}{:>12}{:>15}{:>12}{:>15}", "a", "usados", "un paso son", "usados", "un paso son");
    for (double z : {0.5, 1.0, 10.0, 100.0, 900.0}) {
        std::print("{:>7} m", z);
        for (double cerca : {0.1, 1.0}) {
            if (z < cerca) {
                std::print("{:>27}", "no se ve");
                continue;
            }
            const auto n = double(guardar(z, cerca));
            // region: paso
            const double paso = sacar(n + 1, cerca) - sacar(n, cerca);
            // endregion
            std::print("{:>10.2f} %{:>12.4f} mm", 100 * n / PASOS, 1000 * paso);
        }
        std::println("");
    }
}
