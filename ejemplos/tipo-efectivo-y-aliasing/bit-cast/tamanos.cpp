#include <bit>
#include <cstdint>

std::uint32_t mitad(double x) {
    return std::bit_cast<std::uint32_t>(x);
}
