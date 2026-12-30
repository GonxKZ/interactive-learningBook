#include <bit>
#include <cstdint>
#include <cstring>

// region: byte-a-byte
int byte_a_byte(const char* v, int n, char busco) {
    int i = 0;
    while (i < n && v[i] != busco) ++i;
    return i;
}
// endregion

// region: marca
constexpr std::uint64_t unos = 0x0101010101010101, altos = 0x8080808080808080;

// Pone a 1 el bit de arriba del primer byte que valga cero. Si no hay ninguno, da 0.
constexpr std::uint64_t marca_el_cero(std::uint64_t x) { return (x - unos) & ~x & altos; }
// endregion

// region: ocho
int de_ocho_en_ocho(const char* v, int n, char busco) {
    const std::uint64_t repetido = unos * static_cast<unsigned char>(busco);
    int i = 0;
    for (; i + 8 <= n; i += 8) {
        std::uint64_t ocho;
        std::memcpy(&ocho, v + i, 8);
        if (const std::uint64_t marca = marca_el_cero(ocho ^ repetido)) return i + std::countr_zero(marca) / 8;
    }
    while (i < n && v[i] != busco) ++i;
    return i;
}
// endregion

int con_memchr(const char* v, int n, char busco) {
    const void* donde = std::memchr(v, busco, n);
    return donde ? static_cast<const char*>(donde) - v : n;
}
