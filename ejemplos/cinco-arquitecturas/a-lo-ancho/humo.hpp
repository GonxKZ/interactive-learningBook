#pragma once
#include <cstddef>

inline constexpr float DT = 1.0F / 128.0F;
inline constexpr float SUBE = 0.5F, FRENA = 127.0F / 128.0F, REBOTA = 0.5F;

struct Humo {
    std::size_t cuantos;
    float *__restrict x, *__restrict y, *__restrict vx, *__restrict vy;
};

void con_saltos(Humo h, float lado);
void sin_saltos(Humo h, float lado);
