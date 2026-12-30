#include "medir.hpp"
#include <algorithm>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

// region: pasear
constexpr int cuantos = 1 << 21;  // dos millones de casillas de 64 bytes

struct alignas(64) Casilla {
    int siguiente;
};

extern "C" {
[[gnu::noipa]] int en_orden(const std::vector<Casilla>& casillas) {
    int aqui = 0;
    for (int i = 0; i < cuantos; i++) aqui = casillas[aqui].siguiente;
    return aqui;
}

[[gnu::noipa]] int a_saltos(const std::vector<Casilla>& casillas) {
    int aqui = 0;
    for (int i = 0; i < cuantos; i++) aqui = casillas[aqui].siguiente;
    return aqui;
}
}
// endregion

std::vector<Casilla> camino(const std::vector<int>& orden) {
    std::vector<Casilla> casillas(cuantos);
    for (int i = 0; i < cuantos; i++)
        casillas[orden[i]].siguiente = orden[(i + 1) % cuantos];
    return casillas;
}

template <class Pasear>
double por_casilla(Pasear pasear, const std::vector<Casilla>& casillas) {
    std::vector<double> tandas;
    for (int vez = 0; vez < 21; vez++) {
        auto antes = ciclos();
        usar(pasear(casillas));
        tandas.push_back(double(ciclos() - antes) / cuantos);
    }
    std::ranges::sort(tandas);
    return tandas[10];
}

int main(int argc, char**) {
    fijar();
    std::vector<int> orden(cuantos);
    std::iota(orden.begin(), orden.end(), 0);
    auto seguidas = camino(orden);
    std::shuffle(orden.begin(), orden.end(), std::mt19937(1));
    auto barajadas = camino(orden);
    if (argc > 1) {  // solo los dos paseos, para contar instrucciones
        usar(en_orden(seguidas));
        usar(a_saltos(barajadas));
        return 0;
    }
    std::printf("en_orden  %6.1f ciclos por casilla\n",
                por_casilla(en_orden, seguidas));
    std::printf("a_saltos  %6.1f ciclos por casilla\n",
                por_casilla(a_saltos, barajadas));
}
