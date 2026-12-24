#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

using Cuenta = std::uint64_t(const std::uint64_t*, int);
Cuenta una_a_una, con_cuatro_totales, el_compilador, con_tabla, harley_seal, con_vpopcntq;

int main() {
    fijar();
    std::mt19937_64 azar(1);
    std::vector<std::uint64_t> v(131072);
    for (auto& x : v) x = azar();
    std::printf("ciclos por cada 64 bytes      16 KiB  1 MiB\n");
    const auto fila = [&](const char* titulo, Cuenta* f) {
        std::printf("%-28s", titulo);
        for (int n : {2048, 131072}) {
            if (f(v.data(), n) != una_a_una(v.data(), n)) std::abort();
            std::printf("  %5.2f", por_vuelta(n / 8, [&] { return f(v.data(), n); }));
        }
        std::printf("\n");
    };
    fila("popcnt, de una en una", una_a_una);
    fila("popcnt, con cuatro totales", con_cuatro_totales);
    fila("el mismo bucle, con vectores", el_compilador);
    fila("dos tablas de 16", con_tabla);
    fila("Harley y Seal", harley_seal);
    fila("vpopcntq a mano", con_vpopcntq);
}
