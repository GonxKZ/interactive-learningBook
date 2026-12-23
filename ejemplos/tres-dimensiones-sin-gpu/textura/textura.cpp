#include <algorithm>
#include <array>
#include <cmath>
#include <iostream>

constexpr int ANCHO = 320;
// Una pared que empieza a 1 metro de los ojos y acaba a 8, con diez
// tablas de lado a lado.
constexpr double Z0 = 1, Z1 = 8, S0 = 0, S1 = 10;

double mezcla(double a, double b, double t) { return a + t * (b - a); }

// region: las-tres
double en_linea_recta(double t) { return mezcla(S0, S1, t); }

double con_division(double t) {
    double s_z = mezcla(S0 / Z0, S1 / Z1, t);
    double uno_z = mezcla(1 / Z0, 1 / Z1, t);
    return s_z / uno_z;
}

double cada_dieciseis(int x) {
    int desde = x / 16 * 16, hasta = desde + 16;
    double a = con_division(double(desde) / ANCHO);
    double b = con_division(double(hasta) / ANCHO);
    return mezcla(a, b, (x - desde) / 16.0);
}
// endregion

void fila(const char *como, const auto &textura) {
    double peor = 0;
    std::cout << como;
    for (int x = 0; x < ANCHO; x++) {
        double s = textura(x);
        if (x % 5 == 0) std::cout << (int(s) % 2 == 0 ? '#' : '.');
        double error = std::abs(s - con_division(double(x) / ANCHO));
        peor = std::max(peor, error);
    }
    std::cout << "| " << std::round(peor * 100) / 100 << '\n';
}

int main() {
    auto t = [](int x) { return double(x) / ANCHO; };
    fila("sin dividir ", [&](int x) { return en_linea_recta(t(x)); });
    fila("en cada uno ", [&](int x) { return con_division(t(x)); });
    fila("cada 16     ", [](int x) { return cada_dieciseis(x); });
}
