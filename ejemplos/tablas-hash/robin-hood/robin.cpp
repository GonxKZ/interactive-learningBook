#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <random>
#include <utility>
#include <vector>

using Clave = std::uint64_t;
constexpr unsigned bits = 20;
constexpr std::uint64_t casillas = 1u << bits;

std::uint64_t suya(Clave k) { return k * 0xb7d3'5a1e'9c46'f02bu >> (64 - bits); }

std::vector<Clave> casilla(casillas);  // el 0 es «vacía»

// region: distancia
// Cuántas casillas hay desde la suya hasta la i, dando la vuelta si hace falta.
std::uint64_t distancia(Clave k, std::uint64_t i) { return (i - suya(k)) % casillas; }
// endregion

// region: poner
void poner(Clave k, bool robar) {
    for (std::uint64_t i = suya(k);; i = (i + 1) % casillas) {
        if (casilla[i] == 0) {
            casilla[i] = k;
            return;
        }
        if (robar && distancia(casilla[i], i) < distancia(k, i)) std::swap(casilla[i], k);
    }
}
// endregion

// region: fallar
// Casillas que se miran para saber que la clave no está.
std::uint64_t hasta_saberlo(Clave k, bool robar) {
    for (std::uint64_t i = suya(k), miradas = 1;; i = (i + 1) % casillas, ++miradas) {
        if (casilla[i] == 0) return miradas;
        if (robar && distancia(casilla[i], i) < distancia(k, i)) return miradas;
    }
}
// endregion

void probar(const char* nombre, double carga, bool robar) {
    std::mt19937_64 azar(2026);
    std::ranges::fill(casilla, 0);
    const auto n = std::size_t(carga * casillas);
    for (std::size_t j = 0; j < n; ++j) poner(azar(), robar);

    double suma = 0, cuadrados = 0;
    std::uint64_t peor = 0;
    for (std::uint64_t i = 0; i < casillas; ++i) {
        if (casilla[i] == 0) continue;
        const std::uint64_t miradas = distancia(casilla[i], i) + 1;
        suma += double(miradas);
        cuadrados += double(miradas * miradas);
        peor = std::max(peor, miradas);
    }
    const double media = suma / double(n);
    double fallos = 0;
    for (int j = 0; j < 500'000; ++j) fallos += double(hasta_saberlo(azar(), robar));
    std::printf("%.2f %-11s %8.2f %12.2f %8lu %14.2f\n", carga, nombre, media,
                std::sqrt(cuadrados / double(n) - media * media), peor, fallos / 500'000);
}

int main() {
    std::puts("                 casillas miradas si está            si no está");
    std::puts("carga               media   desviación     peor          media");
    for (double carga : {0.5, 0.75, 0.9}) {
        probar("lineal", carga, false);
        probar("Robin Hood", carga, true);
    }
}
