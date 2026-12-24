// Cuánto se distingue según cómo se guarde la profundidad.
#include <cmath>
#include <print>

constexpr double CERCA = 0.1, LEJOS = 1000, PASOS = (1 << 24) - 1;
constexpr double REPARTO = 1 / CERCA - 1 / LEJOS;

// region: maneras
// Las dos van de 0 a 1. La primera da 0 en el plano cercano y la
// segunda, en el lejano.
double derecha(double z) { return (1 / CERCA - 1 / z) / REPARTO; }
double del_reves(double z) { return (1 / z - 1 / LEJOS) / REPARTO; }
// endregion

// Lo contrario, de lo guardado a los metros.
double sacar(double d) { return 1 / (1 / CERCA - d * REPARTO); }
double sacar_del_reves(double d) { return 1 / (1 / LEJOS + d * REPARTO); }

int main() {
    std::println("un paso son, en mm, con el plano cercano a 10 cm\n");
    std::println("{:>9}{:>13}{:>18}{:>18}", "a", "24 bits", "con decimales", "y del revés");
    for (double z : {1.0, 10.0, 100.0, 900.0}) {
        const double n = std::round(derecha(z) * PASOS);
        // region: siguiente
        // El número con decimales que se guarda y el siguiente que existe.
        const auto a = float(derecha(z)), b = float(del_reves(z));
        const float mas = std::nextafter(a, 2.0F), menos = std::nextafter(b, 0.0F);
        // endregion
        std::println("{:>7} m{:>13.4f}{:>18.4f}{:>18.4f}", z,
                     1000 * (sacar((n + 1) / PASOS) - sacar(n / PASOS)), 1000 * (sacar(mas) - sacar(a)),
                     1000 * (sacar_del_reves(menos) - sacar_del_reves(b)));
    }
}
