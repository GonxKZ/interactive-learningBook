#include <bit>
#include <cstdint>
#include <print>

int main() {
    float uno = 1.0f;
    auto convertido = static_cast<std::uint32_t>(uno);
    auto mirado = std::bit_cast<std::uint32_t>(uno);
    std::println("convertido {}", convertido);
    std::println("mirado     {}, en hexadecimal {:#x}", mirado, mirado);
}
