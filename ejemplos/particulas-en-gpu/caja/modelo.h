// El modelo de partículas del libro: constantes, partida y volcado. Las reglas son las de
// ejemplos/particulas/modelo/particulas.c, y la huella tiene que ser la misma.
#pragma once
#include <algorithm>
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>

constexpr float DENSIDAD = 4.0f, RIGIDEZ = 64.0f, GRAVEDAD = 1.0f, DT = 1.0f / 128.0f;

struct Movil {
    std::uint32_t id;
    float x, y, vx, vy;
};

inline float lado_para(int n) { return std::sqrt(static_cast<float>(n) / DENSIDAD); }

inline float uniforme(std::uint32_t &estado) {
    std::uint32_t z = (estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return static_cast<float>((z ^ (z >> 14)) >> 8) / 16777216.0f;
}

inline std::vector<Movil> partida(int n, std::uint32_t semilla = 2026) {
    float lado = lado_para(n);
    std::vector<Movil> todas(n);
    std::uint32_t id = 0;
    for (Movil &p : todas) {
        p.id = id++;
        p.x = uniforme(semilla) * lado;
        p.y = uniforme(semilla) * lado;
        p.vx = uniforme(semilla) - 0.5f;
        p.vy = uniforme(semilla) - 0.5f;
    }
    return todas;
}

/** Una línea por partícula, por orden de identificador, con los bits de sus cuatro números. */
inline void volcar(std::vector<Movil> todas) {
    std::ranges::sort(todas, {}, &Movil::id);
    auto bits = [](float f) { return std::bit_cast<std::uint32_t>(f); };
    for (const Movil &p : todas)
        std::printf("%u %08x %08x %08x %08x\n", p.id, bits(p.x), bits(p.y), bits(p.vx), bits(p.vy));
}
