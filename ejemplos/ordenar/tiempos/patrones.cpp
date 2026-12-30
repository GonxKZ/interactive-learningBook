#include <cstdio>
#include <cstdlib>

#define TAMANO (1 << 24)
#include "entradas.hpp"
#include "radix.hpp"
#include "reloj.hpp"

int main() {
    for (int tanda = 0; tanda < 5; ++tanda)
        for (const auto& [nombre, hacer] : ENTRADAS) {
            const std::vector<std::uint32_t> datos = hacer();
            const auto fila = [&](const char* algoritmo, auto ordenar) {
                std::vector<std::uint32_t> v = datos;
                const double antes = nanosegundos();
                ordenar(v);
                const double tarda = nanosegundos() - antes;
                if (!std::is_sorted(v.begin(), v.end())) std::abort();
                std::printf("%s;%s;%.0f\n", nombre, algoritmo, tarda / 1e6);
                std::fflush(stdout);
            };
            fila("std::sort", [](auto& v) { std::sort(v.begin(), v.end()); });
            fila("stable_sort", [](auto& v) { std::stable_sort(v.begin(), v.end()); });
            fila("radix", radix);
        }
}
