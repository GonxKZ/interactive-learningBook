#include <bit>
#include <cstdint>

// region: trucos
constexpr std::uint32_t quita_el_mas_bajo(std::uint32_t x) { return x & (x - 1); }
constexpr std::uint32_t solo_el_mas_bajo(std::uint32_t x) { return x & -x; }
constexpr bool es_potencia_de_dos(std::uint32_t x) { return x != 0 && (x & (x - 1)) == 0; }

constexpr std::uint32_t sube_a_potencia(std::uint32_t x) {
    x -= 1;
    x |= x >> 1;
    x |= x >> 2;
    x |= x >> 4;
    x |= x >> 8;
    x |= x >> 16;
    return x + 1;
}

constexpr std::int32_t minimo(std::int32_t a, std::int32_t b) { return b ^ ((a ^ b) & -(a < b)); }
// endregion

// region: cuenta
int cuenta_unos(std::uint32_t x) {
    int unos = 0;
    for (; x != 0; x &= x - 1) ++unos;
    return unos;
}
// endregion

// Una función por truco, para ver qué instrucciones salen.
std::uint32_t quitar(std::uint32_t x) { return quita_el_mas_bajo(x); }
std::uint32_t aislar(std::uint32_t x) { return solo_el_mas_bajo(x); }
std::int32_t elige_menor(std::int32_t a, std::int32_t b) { return minimo(a, b); }
std::uint32_t sube_con_or(std::uint32_t x) { return sube_a_potencia(x); }
std::uint32_t sube_con_nombre(std::uint32_t x) { return std::bit_ceil(x); }
