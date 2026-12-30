#pragma once
#include <cstdint>
#include <vector>

using Color = std::uint32_t;

struct Lienzo {
    int ancho, alto;
    std::vector<Color> pixeles = std::vector<Color>(
        static_cast<std::size_t>(ancho) * static_cast<std::size_t>(alto),
        0xffffffff);
    Color& en(std::uint32_t sitio) { return pixeles[sitio]; }
    bool operator==(const Lienzo&) const = default;
};
