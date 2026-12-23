#include "medir.hpp"
#include <algorithm>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

// region: seguir
struct alignas(64) Casilla {
    int siguiente;
};

// Sigue varias cadenas a la vez. Cada lectura espera a la de antes de
// su cadena, y a ninguna de las otras.
int seguir(const std::vector<Casilla>& todas, std::vector<int> aqui,
           int lecturas) {
    for (int i = 0; i < lecturas; i += aqui.size())
        for (int& casilla : aqui) casilla = todas[casilla].siguiente;
    return aqui.back();
}
// endregion

int main() {
    fijar();
    constexpr int casillas = 1 << 21;  // 128 MiB
    std::vector<int> orden(casillas);
    std::iota(orden.begin(), orden.end(), 0);
    std::shuffle(orden.begin(), orden.end(), std::mt19937(1));
    std::vector<Casilla> todas(casillas);
    for (int i = 0; i < casillas; i++)
        todas[orden[i]].siguiente = orden[(i + 1) % casillas];

    // Cada prueba empieza donde acabó la anterior, y así no encuentra
    // nada en la caché.
    const int cuantas[] = {1, 2, 4, 8, 16, 32, 64}, lecturas = 1 << 15;
    std::vector<double> tardan[7];
    int por_donde = 0;
    for (int prueba = 0; prueba < 7 * 101; prueba++) {
        int cadenas = cuantas[prueba % 7];
        std::vector<int> aqui;
        for (int c = 0; c < cadenas; c++)
            aqui.push_back(orden[por_donde + lecturas / cadenas * c]);
        auto antes = ciclos();
        usar(seguir(todas, aqui, lecturas));
        tardan[prueba % 7].push_back(double(ciclos() - antes) / lecturas);
        por_donde = (por_donde + lecturas) % casillas;
    }

    std::printf("cadenas  ciclos por lectura  a la vez\n");
    double una = 0;
    for (int i = 0; i < 7; i++) {
        std::ranges::sort(tardan[i]);
        double mediana = tardan[i][50];
        if (i == 0) una = mediana;
        std::printf("%7d %19.0f %9.1f\n", cuantas[i], mediana,
                    una / mediana);
    }
}
