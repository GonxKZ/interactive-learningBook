#include "medir.hpp"
#include "suma.hpp"
#include <cstdio>
#include <cstdlib>
#include <random>

int main(int cuantos, char** argumentos) {
    fijar();
    for (int cual = 1; cual < cuantos; ++cual) {
        const int circulos = std::atoi(argumentos[cual]);
        std::mt19937 azar{7};
        Formas formas;
        for (int i = 0; i < 65536; ++i)
            if (int(azar() % 100) < circulos)
                formas.push_back(std::make_unique<Circulo>(1.0 + i % 3));
            else
                formas.push_back(std::make_unique<Rectangulo>(2.0, 3.0));
        std::printf("%3d %% de círculos: %4.1f ciclos por forma\n", circulos,
                    por_vuelta(65536, [&] { return suma_de_areas(formas); }));
    }
}
