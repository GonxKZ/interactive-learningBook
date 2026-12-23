// Lo que hacen igual los dos programas: con qué se empieza y cómo se escribe el final.
#pragma once
#include <bit>
#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>

#include "etiqueta.hpp"

struct Pecera {
    std::vector<Chispa> chispas;
    std::vector<Humo> humos;
    std::vector<Metralla> metrallas;
    std::vector<std::uint8_t> clase;  // en qué orden se mueven, mezcladas

    explicit Pecera(int cuantas) {
        std::mt19937 azar{2026};
        const auto numero = [&] { return float(azar() % 4096) / 4096; };
        for (int i = 0; i < cuantas; ++i) {
            const float x = numero(), y = numero(), vx = numero(), vy = numero();
            clase.push_back(std::uint8_t(azar() % 3 + 1));
            if (clase.back() == 1) chispas.push_back({x, y, vx, vy});
            if (clase.back() == 2) humos.push_back({x, y, vx, vy, 1});
            if (clase.back() == 3) metrallas.push_back({x, y, vx, vy, 0, vx * 8});
        }
    }
    // Un puntero por partícula, a donde estén los tres arrays.
    std::vector<Particula> punteros(Chispa* c, Humo* h, Metralla* m) const {
        std::vector<Particula> todas;
        for (const int k : clase)
            todas.push_back(k == 1 ? Particula{c++} : k == 2 ? Particula{h++} : Particula{m++});
        return todas;
    }
    void escribe() const {
        const auto bits = [](const auto& array) {
            for (const auto& una : array) {
                const auto* f = reinterpret_cast<const std::uint32_t*>(&una);
                for (std::size_t k = 0; k < sizeof(una) / 4; ++k) std::printf("%08x ", f[k]);
                std::printf("\n");
            }
        };
        bits(chispas), bits(humos), bits(metrallas);
    }
};
