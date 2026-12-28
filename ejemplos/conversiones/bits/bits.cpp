#include <array>
#include <bit>
#include <cstdint>
#include <print>

int main() {
    float uno = 1.0F;
    std::println("{}", static_cast<std::uint32_t>(uno));
    std::println("{:#x}", std::bit_cast<std::uint32_t>(uno));

    using Bytes = std::array<unsigned char, sizeof(int)>;
    for (unsigned char b : std::bit_cast<Bytes>(123456))
        std::println("{:02x}", b);
}
