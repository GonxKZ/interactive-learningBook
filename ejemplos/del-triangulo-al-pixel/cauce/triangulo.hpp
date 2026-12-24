#pragma once
#include <array>
#include <cmath>
#include <cstdint>

// region: vertice
struct Vertice {
    float x, y, z;
    std::uint8_t r, v, a, alfa;
};
static_assert(sizeof(Vertice) == 16);

constexpr std::array<Vertice, 3> triangulo{{
    {0.0F, 1.0F, 0.0F, 255, 0, 0, 255},
    {-1.0F, -0.75F, 0.0F, 0, 255, 0, 255},
    {1.0F, -0.75F, 0.0F, 0, 0, 255, 255},
}};
// endregion

// region: por
struct Punto {
    float x, y, z, w;
};
using Matriz = std::array<Punto, 4>;  // cuatro columnas

inline Punto por(const Matriz& m, Punto p) {
    const auto fila = [&](float Punto::* de) {
        return m[0].*de * p.x + m[1].*de * p.y
             + m[2].*de * p.z + m[3].*de * p.w;
    };
    return {fila(&Punto::x), fila(&Punto::y), fila(&Punto::z),
            fila(&Punto::w)};
}
// endregion

// region: matrices
constexpr float GIRO = 0.9F, CERCA = 1, LEJOS = 10, FOCO = 2.4F;

// Gira el objeto alrededor de la vertical y lo pone en su sitio.
inline Matriz modelo() {
    const float c = std::cos(GIRO), s = std::sin(GIRO);
    return {{{c, 0, -s, 0}, {0, 1, 0, 0}, {s, 0, c, 0}, {0, 0, -1, 1}}};
}
// La cámara está en (0, 0, 2) y mira hacia las z negativas.
inline Matriz vista() {
    return {{{1, 0, 0, 0}, {0, 1, 0, 0}, {0, 0, 1, 0}, {0, 0, -2, 1}}};
}
inline Matriz proyeccion() {
    const float a = (CERCA + LEJOS) / (CERCA - LEJOS);
    const float b = 2 * CERCA * LEJOS / (CERCA - LEJOS);
    return {{{FOCO, 0, 0, 0}, {0, FOCO, 0, 0}, {0, 0, a, -1}, {0, 0, b, 0}}};
}
// endregion
