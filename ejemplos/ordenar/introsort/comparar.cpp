#include <algorithm>
#include <cstdio>
#include <vector>

#include "entradas.hpp"
#include "introsort.hpp"

int main() {
    std::puts("                         comparaciones de");
    std::puts("                         cada std::sort   por elemento   acaban en heapsort");
    for (const auto& [nombre, hacer] : ENTRADAS) {
        long veces = 0;
        const auto menor = [&](std::uint32_t a, std::uint32_t b) { return ++veces, a < b; };
        std::vector<std::uint32_t> suyo = hacer(), nuestro = suyo;
        std::sort(suyo.begin(), suyo.end(), menor);
        const long la_biblioteca = veces;
        veces = 0;
        con_heapsort = 0;
        introsort(nuestro.data(), static_cast<std::ptrdiff_t>(nuestro.size()), menor);
        if (nuestro != suyo || veces != la_biblioteca) return std::puts("no es el mismo algoritmo"), 1;
        std::printf("%s %14ld %14.1f %18.0f %%\n", en_columna(nombre).c_str(), veces, 1.0 * veces / N,
                    100.0 * static_cast<double>(con_heapsort) / N);
    }
    std::puts("el nuestro ha hecho en las siete tantas comparaciones como std::sort, ni una más");
}
