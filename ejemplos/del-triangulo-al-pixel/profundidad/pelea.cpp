// Un cartel pegado a una pared, mirado desde cada vez más lejos.
#include <cmath>
#include <cstdint>
#include <print>
#include <string>

constexpr double LEJOS = 1000, PASOS = (1 << 24) - 1;
constexpr int ANCHO = 24, ALTO = 9;

double cerca = 0.1;

std::int64_t guardar(double z) {
    const double d = (1 / cerca - 1 / z) / (1 / cerca - 1 / LEJOS);
    return std::llround(d * PASOS);
}

// region: gana
// La pared está inclinada y se aleja medio metro de un lado a otro. El
// cartel va dos centímetros por delante de ella en todos sus puntos.
char gana(int columna, int fila, double metros) {
    const double pared = metros + (columna + fila * 0.37) * 0.5 / ANCHO;
    const double cartel = pared - 0.02;
    return guardar(cartel) < guardar(pared) ? '#' : '.';
}
// endregion

int main() {
    for (auto [plano, titulo] : {std::pair{0.1, "plano cercano a 10 cm"}, std::pair{1.0, "plano cercano a 1 m"}}) {
        cerca = plano;
        std::println("{}\n{:<27}{:<27}{}", titulo, "a 50 m", "a 200 m", "a 800 m");
        for (int f = 0; f < ALTO; ++f) {
            std::string linea;
            for (double metros : {50.0, 200.0, 800.0}) {
                for (int c = 0; c < ANCHO; ++c) linea += gana(c, f, metros);
                linea += "   ";
            }
            std::println("{}", linea.substr(0, 78));
        }
    }
}
