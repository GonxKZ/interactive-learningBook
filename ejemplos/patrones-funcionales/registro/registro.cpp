#include <print>
#include <string>
#include <utility>

#include "contar.hpp"

// region: writer
template <class T>
using ConRegistro = std::pair<T, std::string>;

template <class T>
auto ata(const ConRegistro<T>& c, auto sigue) {
    auto [y, nuevo] = sigue(c.first);
    return ConRegistro<decltype(y)>{std::move(y), c.second + nuevo};
}
// endregion

// region: paso
ConRegistro<double> kilometro(double segundos) {
    return {segundos + 330.5, "un kilómetro más\n"};
}
// endregion

// region: arrastrado
ConRegistro<double> arrastrado(int pasos) {
    ConRegistro<double> c{0, ""};
    for (int i = 0; i < pasos; ++i) c = ata(c, kilometro);
    return c;
}
// endregion

// region: movido
ConRegistro<double> movido(int pasos) {
    ConRegistro<double> c{0, ""};
    for (int i = 0; i < pasos; ++i) {
        auto [y, nuevo] = kilometro(c.first);
        c = {y, std::move(c.second) + nuevo};
    }
    return c;
}
// endregion

// region: aparte
double aparte(int pasos, std::string& registro) {
    double segundos = 0;
    for (int i = 0; i < pasos; ++i) {
        segundos += 330.5;
        registro += "un kilómetro más\n";
    }
    return segundos;
}
// endregion

int main() {
    std::println("{:>7}{:>16}{:>12}{:>12}", "pasos", "arrastrado", "movido", "aparte");
    for (const int pasos : {1000, 2000, 4000}) {
        long antes = total;
        const auto a = arrastrado(pasos);
        const long uno = total - antes;
        antes = total;
        const auto b = movido(pasos);
        const long dos = total - antes;
        antes = total;
        std::string registro;
        const double c = aparte(pasos, registro);
        const long tres = total - antes;
        if (a != b || c != a.first || registro != a.second) return 1;
        std::println("{:>7}{:>16}{:>12}{:>12}", pasos, uno, dos, tres);
    }
}
