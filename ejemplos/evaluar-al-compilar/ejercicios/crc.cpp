#include <array>
#include <cstdint>
#include <print>
#include <string_view>

constexpr auto tabla = [] {
    std::array<std::uint32_t, 256> t{};
    for (std::uint32_t i = 0; i < 256; ++i) {
        std::uint32_t resto = i;
        for (int bit = 0; bit < 8; ++bit)
            resto = resto & 1 ? 0xEDB88320u ^ (resto >> 1) : resto >> 1;
        t[i] = resto;
    }
    return t;
}();

constexpr std::uint32_t crc32(std::string_view texto) {
    std::uint32_t crc = 0xFFFFFFFFu;
    for (unsigned char c : texto)
        crc = tabla[(crc ^ c) & 255] ^ (crc >> 8);
    return ~crc;
}

static_assert(crc32("123456789") == 0xCBF43926u);

int main() { std::println("{:08X}", crc32("123456789")); }
