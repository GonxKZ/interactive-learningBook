#include <cstdlib>
#include <print>
#include <string_view>

#include "gruas.hpp"

// region: casos
[[gnu::noipa]] float al_pintar(Puerto& p) {  // los padres van antes que los hijos
    float suma = 0;
    for (Pieza& esta : p) {
        esta.mundo = esta.de < 0 ? esta.suya : por(p[esta.de].mundo, esta.suya);
        suma += esta.mundo.m[3];
    }
    return suma;
}
[[gnu::noipa]] float con_bandera(Puerto& p, int cuantas) {
    for (int i = 0; i < cuantas; ++i) mueve(p, i, lleva(1, 5, 2));
    float suma = 0;
    for (int i = 0; i < int(p.size()); ++i) suma += mundo(p, i).m[3];
    return suma;
}
// endregion

int main(int, char** argv) {
    Puerto p = monta();
    float total = 0;
    const std::string_view como = argv[1];
    for (int f = 0; f < std::atoi(argv[2]); ++f) {
        if (como == "sin") {
            for (Pieza& esta : p) esta.suya = lleva(1, 5, 2);
            total += al_pintar(p);
        } else {
            total += con_bandera(p, como == "todas" ? int(p.size()) : 0);
        }
    }
    std::println("{}", total);
}
