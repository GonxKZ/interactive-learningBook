#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <string_view>
#include <vector>

/** Un millón de números al azar, los mismos que en entera.rs. */
std::vector<std::uint32_t> al_azar() {
    std::vector<std::uint32_t> v(1 << 20);
    std::uint32_t x = 12345;
    for (std::uint32_t& uno : v) {
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        uno = x;
    }
    return v;
}

int main(int, char** palabras) {
    std::vector<std::uint32_t> v = al_azar();
    if (palabras[1] == std::string_view{"ordena"}) std::sort(v.begin(), v.end());
    std::printf("%u\n", v[7]);
}
