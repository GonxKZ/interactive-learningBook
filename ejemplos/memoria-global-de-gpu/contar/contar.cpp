#include <cstdint>
#include <cstdio>
#include <functional>
#include <random>
#include <set>

// region: contar
// Lo que toca un warp cuando el carril `c` pide `ancho` bytes en la dirección `donde(c)`.
struct Tocado {
    std::size_t sectores, lineas;
    double usado;
};
Tocado contar(int ancho, const std::function<std::uint64_t(int)> &donde) {
    std::set<std::uint64_t> bytes, sectores, lineas;
    for (int c = 0; c < 32; ++c)
        for (int b = 0; b < ancho; ++b) {
            const std::uint64_t d = donde(c) + b;
            bytes.insert(d), sectores.insert(d / 32), lineas.insert(d / 128);
        }
    return {sectores.size(), lineas.size(), 100.0 * bytes.size() / (32.0 * sectores.size())};
}
// endregion

int main() {
    std::mt19937_64 azar(1);
    std::uint64_t sitios[32];
    for (auto &s : sitios) s = azar() % (1 << 18) * 4;
    std::printf("%-34s %8s %7s %8s\n", "", "sectores", "lineas", "usado");
    auto probar = [](const char *nombre, int ancho, const std::function<std::uint64_t(int)> &donde) {
        const auto [sectores, lineas, usado] = contar(ancho, donde);
        std::printf("%-34s %8zu %7zu %6.0f %%\n", nombre, sectores, lineas, usado);
    };
    probar("float seguidos", 4, [](int c) { return c * 4; });
    probar("float seguidos, 4 bytes corridos", 4, [](int c) { return c * 4 + 4; });
    probar("double seguidos", 8, [](int c) { return c * 8; });
    probar("double de tres en tres", 8, [](int c) { return c * 24; });
    probar("float en orden contrario", 4, [](int c) { return (31 - c) * 4; });
    probar("un float de una matriz, por columna", 4, [](int c) { return c * 4096 * 4ull; });
    probar("float al azar en 1 MiB", 4, [&](int c) { return sitios[c]; });
    probar("todos el mismo float", 4, [](int) { return 0; });
}
