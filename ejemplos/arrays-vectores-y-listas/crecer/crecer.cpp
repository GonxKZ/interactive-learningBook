#include <algorithm>
#include <cstdint>
#include <print>

// region: contar
struct Cuenta {
    std::int64_t mudanzas = 0;
    std::int64_t copias = 0;
};

// Mete n elementos de uno en uno y cuenta lo que se copia al crecer.
template <class Crecer>
Cuenta contar(std::int64_t n, Crecer crecer) {
    Cuenta cuenta;
    std::int64_t capacidad = 1;
    for (std::int64_t dentro = 0; dentro < n; ++dentro) {
        if (dentro == capacidad) {
            capacidad = crecer(capacidad);
            cuenta.mudanzas += 1;
            cuenta.copias += dentro;
        }
    }
    return cuenta;
}
// endregion

int main() {
    const auto mil_mas = [](std::int64_t m) { return m + 1000; };
    const auto por_uno_y_medio = [](std::int64_t m) { return std::max(m + 1, m * 3 / 2); };
    const auto doble = [](std::int64_t m) { return m * 2; };

    std::println("{:>9} {:>15} {:>12} {:>12}", "n", "m + 1000", "m * 1,5", "m * 2");
    for (std::int64_t n = 1000; n <= 10'000'000; n *= 10)
        std::println("{:>9} {:>15} {:>12} {:>12}", n,
                     contar(n, mil_mas).copias,
                     contar(n, por_uno_y_medio).copias,
                     contar(n, doble).copias);
    std::println("mudanzas para diez millones: {}, {} y {}",
                 contar(10'000'000, mil_mas).mudanzas,
                 contar(10'000'000, por_uno_y_medio).mudanzas,
                 contar(10'000'000, doble).mudanzas);
}
