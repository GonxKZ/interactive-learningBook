#include "contar.hpp"

#include <algorithm>
#include <print>
#include <vector>

// region: funciones
double total(std::vector<Particula> todas) {
    double suma = 0;
    for (auto p : todas) suma += p.altura;
    return suma;
}

Particula la_mas_alta(const std::vector<Particula>& todas) {
    Particula mejor = todas[0];
    for (const auto& p : todas)
        if (p.altura > mejor.altura) mejor = p;
    return mejor;
}

void bajar(std::vector<Particula>& todas) {
    for (auto& p : todas) p.altura -= 1;
}
// endregion

template <class Funcion>
void contar(const char* cual, Funcion f) {
    copias = 0;
    f();
    std::println("{:14}{} copias", cual, copias);
}

int main() {
    // region: llamar
    std::vector<Particula> todas(4);
    for (int i = 0; i < 4; ++i) todas[i].altura = i;
    // endregion
    contar("total", [&] { total(todas); });
    contar("la_mas_alta", [&] { la_mas_alta(todas); });
    contar("bajar", [&] { bajar(todas); });
}
