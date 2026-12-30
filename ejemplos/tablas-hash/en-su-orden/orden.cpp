#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <random>
#include <utility>
#include <vector>

using Clave = std::uint64_t;

// region: tabla
struct Tabla {
    std::uint64_t impar;
    unsigned bits = 4;
    std::size_t dentro = 0;
    std::vector<Clave> casilla = std::vector<Clave>(16);  // el 0 es «vacía»
    std::uint64_t miradas = 0;
    std::uint64_t mudadas = 0;

    explicit Tabla(std::uint64_t z) : impar(z) {}

    void colocar(Clave k) {
        std::uint64_t i = k * impar >> (64 - bits);
        for (++miradas; casilla[i] != 0; ++miradas) i = (i + 1) % casilla.size();
        casilla[i] = k;
    }

    void poner(Clave k) {
        if (4 * (dentro + 1) > 3 * casilla.size()) doblar();
        colocar(k);
        ++dentro;
    }

    void doblar() {
        const auto vieja = std::exchange(casilla, std::vector<Clave>(2 * casilla.size()));
        ++bits;
        for (Clave k : vieja) {
            if (k == 0) continue;
            colocar(k);
            ++mudadas;
        }
    }
};
// endregion

int main() {
    std::mt19937_64 azar(2026);
    const std::uint64_t z = azar() | 1, otro = azar() | 1;
    const int n = 50'000;

    // region: copiar
    Tabla original(z);
    for (int i = 0; i < n; ++i) original.poner(azar());

    Tabla misma(z), distinta(otro);
    for (Clave k : original.casilla)
        if (k != 0) misma.poner(k);
    for (Clave k : original.casilla)
        if (k != 0) distinta.poner(k);
    // endregion

    auto fila = [&](const char* nombre, const Tabla& t) {
        std::printf("%-36s %10.2f miradas %6.2f mudanzas por clave\n", nombre, double(t.miradas) / n, double(t.mudadas) / n);
    };
    fila("en el orden en que llegan", original);
    fila("copiada, con la misma función", misma);
    fila("copiada, con otra función", distinta);
}
