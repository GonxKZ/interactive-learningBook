#pragma once
#include <array>
#include <cstddef>
#include <cstdint>
#include <vector>

// region: recuento
/** Reparte `de` en `a` según una cifra de cada clave, y deja en su orden a los que tienen la misma. */
template <std::size_t Cifras, class T, class Cifra>
void repartir(const std::vector<T>& de, std::vector<T>& a, Cifra cifra) {
    std::array<std::size_t, Cifras> donde{};
    for (const T& uno : de) ++donde[cifra(uno)];
    std::size_t llevamos = 0;
    for (std::size_t& hueco : donde) {
        const std::size_t cuantos = hueco;
        hueco = llevamos;
        llevamos += cuantos;
    }
    for (const T& uno : de) a[donde[cifra(uno)]++] = uno;
}
// endregion

// region: radix
/** Cuatro repartos por bytes, empezando por el que menos pesa. */
inline void radix(std::vector<std::uint32_t>& v) {
    std::vector<std::uint32_t> otro(v.size());
    for (int bits = 0; bits < 32; bits += 8) {
        repartir<256>(v, otro, [bits](std::uint32_t x) { return x >> bits & 255; });
        v.swap(otro);
    }
}
// endregion
