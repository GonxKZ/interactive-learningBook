#pragma once
#include <random>
#include <ranges>
#include "orden.hpp"

// Un trazo recto de `largo` pasos con un pincel redondo.
inline std::vector<std::uint32_t> trazo(const Lienzo& l, std::mt19937& azar,
                                        int largo, int radio) {
    std::vector<std::uint32_t> sitios;
    int x = static_cast<int>(azar() % static_cast<unsigned>(l.ancho));
    int y = static_cast<int>(azar() % static_cast<unsigned>(l.alto));
    const int dx = static_cast<int>(azar() % 3) - 1;
    const int dy = dx == 0 ? 1 : static_cast<int>(azar() % 3) - 1;
    for (int i = 0; i < largo; ++i, x += dx, y += dy)
        for (int v = -radio; v <= radio; ++v)
            for (int u = -radio; u <= radio; ++u)
                if (u * u + v * v <= radio * radio && x + u >= 0 &&
                    y + v >= 0 && x + u < l.ancho && y + v < l.alto)
                    sitios.push_back(
                        static_cast<std::uint32_t>((y + v) * l.ancho + x + u));
    std::ranges::sort(sitios);
    const auto sobran = std::ranges::unique(sitios);
    sitios.erase(sobran.begin(), sobran.end());
    return sitios;
}

inline std::vector<std::uint32_t> todo(const Lienzo& l) {
    std::vector<std::uint32_t> s(l.pixeles.size());
    std::ranges::copy(std::views::iota(0u, static_cast<unsigned>(s.size())),
                      s.begin());
    return s;
}
