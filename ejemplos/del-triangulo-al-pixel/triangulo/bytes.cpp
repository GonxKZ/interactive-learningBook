#include <array>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <print>
#include <vector>

// region: vertice
struct Vertice {
    float x, y, z;
    std::uint8_t r, v, a, alfa;
};
static_assert(sizeof(Vertice) == 16);

constexpr std::array<Vertice, 3> triangulo{{
    {0.0F, 1.0F, 0.0F, 255, 0, 0, 255},
    {-1.0F, -0.75F, 0.0F, 0, 255, 0, 255},
    {1.0F, -0.75F, 0.0F, 0, 0, 255, 255},
}};
// endregion

// region: atributo
struct Atributo {
    std::size_t paso, desplazamiento;
};
template <typename T, std::size_t Cuantos>
std::array<T, Cuantos> leer(const std::vector<std::byte>& bufer,
                            Atributo de, std::size_t vertice) {
    std::array<T, Cuantos> valor{};
    const std::size_t donde = vertice * de.paso + de.desplazamiento;
    std::memcpy(valor.data(), &bufer.at(donde), sizeof valor);
    return valor;
}
// endregion

int main() {
    static_assert(std::endian::native == std::endian::little);
    std::vector<std::byte> bufer(sizeof triangulo);
    std::memcpy(bufer.data(), triangulo.data(), bufer.size());
    std::ofstream("triangulo.bin", std::ios::binary)
        .write(reinterpret_cast<const char*>(bufer.data()), std::streamsize(bufer.size()));

    for (std::size_t i = 0; i < bufer.size(); ++i) {
        if (i % 16 == 0) std::print("{:>3} ", i);
        std::print("{}{:02x}", i % 4 == 0 ? "  " : " ", std::to_integer<int>(bufer[i]));
        if (i % 16 == 15) std::println("");
    }
    std::println("");
    // region: leer
    const Atributo posicion{16, 0}, color{16, 12};
    for (std::size_t i = 0; i < 3; ++i) {
        const auto [x, y, z] = leer<float, 3>(bufer, posicion, i);
        const auto [r, v, a, alfa] =
            leer<std::uint8_t, 4>(bufer, color, i);
        std::println("vértice {}  ({:5.2f}, {:5.2f}, {:5.2f})  "
                     "color ({}, {}, {}, {})",
                     i, x, y, z, r, v, a, alfa);
    }
    // endregion
}
