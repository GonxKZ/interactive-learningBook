#include <bit>
#include <cstdint>
#include <print>

constexpr std::uint32_t bits = std::bit_cast<std::uint32_t>(1.0f);
static_assert(bits == 0x3f800000);

int main() {
    std::println("{:08x}", std::bit_cast<std::uint32_t>(-0.0f));
}
