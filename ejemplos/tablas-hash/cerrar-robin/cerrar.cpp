#include <cstdint>
#include <cstdio>
#include <random>
#include <set>
#include <utility>
#include <vector>

using Clave = std::uint64_t;
constexpr unsigned bits = 10;
constexpr std::uint64_t casillas = 1u << bits;

std::vector<Clave> casilla(casillas);  // el 0 es «vacía»

std::uint64_t siguiente(std::uint64_t i) { return (i + 1) % casillas; }
std::uint64_t suya(Clave k) { return k * 0xb7d3'5a1e'9c46'f02bu >> (64 - bits); }
std::uint64_t distancia(Clave k, std::uint64_t i) { return (i - suya(k)) % casillas; }

void poner(Clave k) {
    std::uint64_t i = suya(k);
    for (; casilla[i] != 0; i = siguiente(i))
        if (distancia(casilla[i], i) < distancia(k, i)) std::swap(casilla[i], k);
    casilla[i] = k;
}

bool esta(Clave k) {
    for (std::uint64_t i = suya(k);; i = siguiente(i)) {
        if (casilla[i] == k) return true;
        if (casilla[i] == 0 || distancia(casilla[i], i) < distancia(k, i)) return false;
    }
}

// region: quitar
void quitar(Clave k) {
    std::uint64_t i = suya(k);
    while (casilla[i] != k) i = siguiente(i);
    // Las de detrás retroceden una casilla hasta que una ya esté en la suya.
    for (std::uint64_t j = siguiente(i); casilla[j] != 0 && distancia(casilla[j], j) > 0; j = siguiente(j)) {
        casilla[i] = casilla[j];
        i = j;
    }
    casilla[i] = 0;
}
// endregion

// region: invariante
// De una casilla a la siguiente, la distancia sube uno como mucho,
// y detrás de una vacía solo puede haber una vacía o una clave en su sitio.
bool invariante() {
    for (std::uint64_t i = 0; i < casillas; ++i) {
        const Clave aqui = casilla[i], otra = casilla[siguiente(i)];
        if (otra == 0) continue;
        const std::uint64_t tope = aqui == 0 ? 0 : distancia(aqui, i) + 1;
        if (distancia(otra, siguiente(i)) > tope) return false;
    }
    return true;
}
// endregion

int main() {
    std::mt19937_64 azar(2026);
    std::set<Clave> modelo;
    long puestas = 0, quitadas = 0;
    // region: probar
    for (int paso = 0; paso < 200'000; ++paso) {
        const Clave k = 1 + azar() % 1200;  // pocas claves, para que se repitan
        if (modelo.contains(k)) {
            modelo.erase(k);
            quitar(k);
            ++quitadas;
        } else if (modelo.size() < casillas * 9 / 10) {
            modelo.insert(k);
            poner(k);
            ++puestas;
        }
        const Clave otra = 1 + azar() % 1200;
        if (esta(otra) != modelo.contains(otra) || (paso % 100 == 0 && !invariante())) {
            std::printf("falla en el paso %d\n", paso);
            return 1;
        }
    }
    // endregion
    std::printf("%ld puestas y %ld quitadas, sin una diferencia con std::set\n", puestas, quitadas);
}
