// Tres bolas, una al lado de otra, con más o con menos términos.
#include <array>
#include <functional>
#include <print>
#include <string>

#include "luz.hpp"

constexpr int ANCHO = 22, ALTO = 11;
constexpr std::string_view TINTA = " .:-=+*#%@";
const V LUZ = unidad({-0.5, 0.7, 0.6}), OJOS{0, 0, 1};

using Cuenta = std::function<double(V)>;

void tres(std::array<Cuenta, 3> cuentas, double blanco) {
    for (int f = 0; f < ALTO; ++f) {
        std::string linea;
        for (const auto& cuenta : cuentas) {
            for (int c = 0; c < ANCHO; ++c) {
                const double x = (c + 0.5) / ANCHO * 2 - 1, y = 1 - (f + 0.5) / ALTO * 2;
                const double z2 = 1 - x * x - y * y;
                if (z2 < 0) {
                    linea += ' ';
                    continue;
                }
                // La pantalla espera el número de sRGB, y aquí basta con la raíz.
                const double luz = std::sqrt(std::clamp(cuenta({x, y, std::sqrt(z2)}) / blanco, 0.0, 1.0));
                linea += TINTA[std::size_t(1 + luz * 8.999)];
            }
            linea += "  ";
        }
        std::println("{}", linea.substr(0, linea.find_last_not_of(' ') + 1));
    }
}

int main(int cuantos, char**) {
    constexpr double COLOR = 0.5, LLEGA = 3;  // lo que refleja, y la luz que le llega
    if (cuantos == 1) {
        std::println("{:<24}{:<24}{}", "solo el color", "con el coseno", "y con el brillo");
        // region: sumar
        const auto plano = [](V) { return COLOR / pi; };
        const auto coseno = [](V n) {
            return COLOR / pi * LLEGA * std::max(0.0, punto(n, LUZ));
        };
        const auto todo = [&](V n) {
            const double c = std::max(0.0, punto(n, LUZ));
            const double sale = COLOR / pi + brillo(n, LUZ, OJOS, 0.35, 0.04);
            return sale * LLEGA * c;
        };
        // endregion
        tres({plano, coseno, todo}, 1);
        return 0;
    }
    std::array<Cuenta, 3> metal;
    std::array<double, 3> rugosidad{0.2, 0.4, 0.8}, mas{};
    for (std::size_t i = 0; i < 3; ++i)
        metal[i] = [&, i](V n) { return brillo(n, LUZ, OJOS, rugosidad[i], 1) * std::max(0.0, punto(n, LUZ)); };
    std::println("{:<24}{:<24}{}", "rugosidad 0,2", "rugosidad 0,4", "rugosidad 0,8");
    tres(metal, 1);
    for (std::size_t i = 0; i < 3; ++i) {
        mas[i] = metal[i](unidad(LUZ + OJOS));
        std::print("{:<24}", std::format("en el centro, {:.2f}", mas[i]));
    }
    std::println("");
}
