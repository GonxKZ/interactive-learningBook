#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <vector>
using Filtro = int(int*, const int*, int, int);
Filtro con_salto, sin_salto, comprimiendo, comprimiendo_a_memoria;
int main() {
    fijar();
    constexpr int n = 262144;  // con menos, el procesador se aprende qué números pasan
    std::vector<int> v(n), sale(n + 16), bien(n + 16);
    std::mt19937 azar(1);
    for (int& x : v) x = azar() % 100;
    std::printf("ciclos por número         0 %%   10 %%   50 %%   90 %%  100 %%\n");
    const auto fila = [&](const char* t, Filtro* f) {
        std::printf("%-22s", t);
        for (int tope : {0, 10, 50, 90, 100}) {
            const int cuantos = con_salto(bien.data(), v.data(), n - 3, tope);
            if (f(sale.data(), v.data(), n - 3, tope) != cuantos || std::memcmp(sale.data(), bien.data(), cuantos * 4)) std::abort();
            std::printf("  %5.2f", por_vuelta(n, [&] { return f(sale.data(), v.data(), n, tope); }));
        }
        std::printf("\n");
    };
    fila("con salto", con_salto);
    fila("sin salto", sin_salto);
    fila("comprimiendo", comprimiendo);
    fila("directo a la memoria", comprimiendo_a_memoria);
}
