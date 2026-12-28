#include <algorithm>
#include <bit>
#include <cstddef>
#include <cstdint>

struct alignas(64) Bloque {
    std::uint32_t antes[4];
    std::uint64_t altos[3], bajos[3];
};

static std::uint64_t primeras(std::uint64_t cuantos) {
    return ((std::uint64_t{1} << (cuantos & 63)) - 1) | (0 - (cuantos >> 6));
}

std::uint32_t rango(const Bloque* bloques, unsigned letra, std::size_t i) {
    const Bloque& b = bloques[i / 192];
    const auto faltan = static_cast<int>(i % 192);
    const std::uint64_t alto = std::uint64_t{letra >> 1} - 1, bajo = std::uint64_t{letra & 1} - 1;
    std::uint32_t van = b.antes[letra];
    for (int w = 0; w < 3; ++w) {
        const std::uint64_t iguales = (b.altos[w] ^ alto) & (b.bajos[w] ^ bajo);
        const auto cuentan = static_cast<std::uint64_t>(std::clamp(faltan - 64 * w, 0, 64));
        van += static_cast<std::uint32_t>(std::popcount(iguales & primeras(cuentan)));
    }
    return van;
}
