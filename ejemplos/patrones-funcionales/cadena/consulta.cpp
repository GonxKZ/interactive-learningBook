#include <cstdint>
#include <cstdlib>
#include <cstdio>
#include <vector>

#include "carrera.hpp"

std::optional<long> con_if(const Carrera&, int);
std::optional<long> encadenada(const Carrera&, int);

int main(int cuantos, char** argv) {
    // 1000 dorsales. A una de cada cinco le falta algo por el camino.
    constexpr int N = 1000;
    std::vector<std::optional<int>> dorsales;
    std::vector<Corredor> corredores;
    std::vector<Club> clubes;
    std::vector<Entrenador> entrenadores;
    for (int i = 0; i < N; ++i) {
        dorsales.push_back(i % 20 == 3 ? std::optional<int>{} : N - 1 - i);
        corredores.push_back({i % 20 == 7 ? std::optional<int>{} : i % 90});
    }
    for (int i = 0; i < 90; ++i) {
        clubes.push_back({i % 18 == 2 ? std::optional<int>{} : i / 2});
        entrenadores.push_back({600'000'000L + i});
    }
    const Carrera c{dorsales, corredores, clubes, entrenadores};
    const int vueltas = cuantos > 2 ? std::atoi(argv[2]) : 1;
    const auto que = argv[1][0] == 'i' ? con_if : encadenada;
    long suma = 0;
    int hay = 0;
    for (int v = 0; v < vueltas; ++v)
        for (int d = 0; d < N; ++d)
            if (const auto telefono = que(c, d)) {
                suma += *telefono;
                ++hay;
            }
    std::printf("%d de %d, %ld\n", hay / vueltas, N, suma / vueltas);
}
