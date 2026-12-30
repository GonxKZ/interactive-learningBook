#include <cstdio>
#include <random>
#include <string_view>

#include "algoritmos.hpp"

std::vector<int> memoria;
std::vector<int> miradas;

int main(int, char** palabras) {
    constexpr int N = 4096, COLUMNAS = 76, FILAS = 16;
    const std::string_view cual = palabras[1];
    std::mt19937 azar(4);
    memoria.resize(2 * N);
    for (int i = 0; i < N; ++i) memoria[i] = static_cast<int>(azar() >> 1);
    Espia::al_mirar = [](const int* p) { miradas.push_back(static_cast<int>(p - memoria.data())); };

    const Espia v{memoria.data()};
    (cual == "std::sort" ? rapida : cual == "heapsort" ? monticulo : cual == "mergesort" ? mezcla : por_bytes)(v, N);

    const bool dos_arrays = *std::max_element(miradas.begin(), miradas.end()) >= N;
    const int alto = dos_arrays ? 2 * FILAS : FILAS, casillas = dos_arrays ? 2 * N : N;
    std::vector<std::vector<long>> veces(alto, std::vector<long>(COLUMNAS));
    for (std::size_t t = 0; t < miradas.size(); ++t)
        ++veces[static_cast<long>(miradas[t]) * alto / casillas][t * COLUMNAS / miradas.size()];

    const double reparto = static_cast<double>(miradas.size()) / COLUMNAS / alto;
    std::printf("%s, %zu accesos a %d enteros\n", palabras[1], miradas.size(), N);
    for (int f = 0; f < alto; ++f) {
        if (dos_arrays && f == FILAS) std::printf("%s\n", std::string(COLUMNAS, '-').c_str());
        for (int c = 0; c < COLUMNAS; ++c) {
            const double cuanto = veces[f][c] / reparto;
            std::putchar(cuanto == 0 ? ' ' : cuanto < 0.5 ? '.' : cuanto < 2 ? ':' : cuanto < 6 ? '+' : '#');
        }
        std::putchar('\n');
    }
}
