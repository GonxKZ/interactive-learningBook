// Ordenar por una curva y sacar el árbol entero de esa ordenación.
#pragma once
#include <bit>

#include "construir.hpp"

// region: codigo
// Abre los 10 bits de x para dejar dos huecos detrás de cada uno.
constexpr std::uint32_t abre(std::uint32_t x) {
    x = (x | x << 16) & 0x030000FF;
    x = (x | x << 8) & 0x0300F00F;
    x = (x | x << 4) & 0x030C30C3;
    x = (x | x << 2) & 0x09249249;
    return x;
}
constexpr std::uint32_t codigo(std::uint32_t x, std::uint32_t y,
                               std::uint32_t z) {
    return abre(x) << 2 | abre(y) << 1 | abre(z);
}
// endregion

// region: cierra
constexpr std::uint32_t cierra(std::uint32_t x) {
    x &= 0x09249249;
    x = (x | x >> 2) & 0x030C30C3;
    x = (x | x >> 4) & 0x0300F00F;
    x = (x | x >> 8) & 0x030000FF;
    x = (x | x >> 16) & 0x000003FF;
    return x;
}
// endregion
static_assert([] {
    for (std::uint32_t i = 0; i < 1024; ++i)
        if (cierra(codigo(9, 7, i)) != i || cierra(codigo(i, 7, 9) >> 2) != i ||
            cierra(codigo(7, i, 9) >> 1) != i)
            return false;
    return true;
}());
static_assert(codigo(1023, 0, 0) == 0x24924924 && codigo(5, 3, 1) == 0b100010111);

struct Clave {
    std::uint32_t codigo, cual;
    auto operator<=>(const Clave&) const = default;
};

inline std::vector<Clave> claves(const Escena& e) {
    Caja centros;
    for (const Triangulo& t : e) centros.crece(caja_de(t).centro());
    const V d = centros.mayor - centros.menor;
    std::vector<Clave> k;
    for (std::uint32_t i = 0; i < e.size(); ++i) {
        const V c = caja_de(e[i]).centro() - centros.menor;
        const auto en = [](float x, float ancho) { return std::min(static_cast<std::uint32_t>(x / ancho * 1024), 1023U); };
        k.push_back({codigo(en(c.x, d.x), en(c.y, d.y), en(c.z, d.z)), i});
    }
    std::ranges::sort(k);
    return k;
}

// Cuántos bits iguales tienen al principio las claves i y j.
inline int comunes(std::span<const Clave> k, int i, int j) {
    if (j < 0 || j >= static_cast<int>(k.size())) return -1;
    const std::uint32_t x = k[i].codigo ^ k[j].codigo;
    if (x != 0) return std::countl_zero(x);
    // Con el mismo código, se desempata con el lugar.
    return 32 + std::countl_zero(static_cast<std::uint32_t>(i ^ j));
}

struct Interno {
    int primero, ultimo, corte;
};

// region: karras
// El nodo i, sin saber nada de los demás.
inline Interno interno(std::span<const Clave> k, int i) {
    // Hacia qué lado sigue: el del vecino que más se le parece.
    const int d = comunes(k, i, i + 1) > comunes(k, i, i - 1) ? 1 : -1;
    const int minimo = comunes(k, i, i - d);
    int lejos = 2;
    while (comunes(k, i, i + lejos * d) > minimo) lejos *= 2;
    int l = 0;  // hasta dónde llega, por mitades
    for (int t = lejos / 2; t >= 1; t /= 2)
        if (comunes(k, i, i + (l + t) * d) > minimo) l += t;
    const int j = i + l * d, suyos = comunes(k, i, j);
    int s = 0;  // y dónde cambia el primer bit distinto
    for (int t = l; t > 1;) {
        t = (t + 1) / 2;
        if (comunes(k, i, i + (s + t) * d) > suyos) s += t;
    }
    return {std::min(i, j), std::max(i, j), i + s * d + std::min(d, 0)};
}
// endregion
