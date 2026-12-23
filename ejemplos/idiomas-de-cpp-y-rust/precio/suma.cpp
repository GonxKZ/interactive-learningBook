#include <algorithm>
#include <cstdio>
#include <cstring>
#include <random>
#include <vector>

#include "chispa.hpp"
#include "contar.hpp"

constexpr int CUANTAS = 100'000;

template <class Chispa>
int prueba(bool suma, bool baraja = false) {
    std::vector<Chispa> todas;
    todas.reserve(CUANTAS);
    for (int i = 0; i < CUANTAS; ++i) todas.emplace_back(static_cast<float>(i % 7));
    std::mt19937 azar{2026};
    if (baraja)  // de atrás adelante, cada una con otra de las que quedan
        for (std::size_t i = todas.size() - 1; i > 0; --i)
            if (const std::size_t j = azar() % (i + 1); j != i)
                std::swap(todas[i], todas[j]);
    float total = 0;
    if (suma)
        for (const Chispa& c : todas) total += c.altura();
    std::printf("%zu %.1f %ld %.0f\n", sizeof(Chispa),
                static_cast<double>(bytes) / CUANTAS, peticiones,
                static_cast<double>(total));
    return 0;
}

int main(int, char** argv) {
    const bool suma = std::strcmp(argv[2], "todo") == 0;
    if (std::strcmp(argv[1], "vista") == 0) return prueba<ALaVista>(suma);
    if (std::strcmp(argv[1], "archivo") == 0) return prueba<EnOtroArchivo>(suma);
    return prueba<ConPuntero>(suma, std::strcmp(argv[1], "barajado") == 0);
}
