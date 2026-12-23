// Un claustro con un millón justo de triángulos.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <limits>
#include <random>
#include <vector>

struct V {
    float x, y, z;
    float operator[](int k) const { return k == 0 ? x : k == 1 ? y : z; }
    friend V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
    friend V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
    friend V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; }
};
inline float punto(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V cruz(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline V unidad(V a) { return a * (1 / std::sqrt(punto(a, a))); }

struct Triangulo {
    V a, b, c;
};

using Escena = std::vector<Triangulo>;

// Una rejilla doblada como diga `sitio`, con dos triángulos por cuadro.
template <typename Sitio>
void doblada(Escena& e, int ancho, int alto, Sitio sitio) {
    for (int j = 0; j < alto; ++j)
        for (int i = 0; i < ancho; ++i) {
            const V a = sitio(i, j), b = sitio(i + 1, j), c = sitio(i, j + 1), d = sitio(i + 1, j + 1);
            e.push_back({a, b, c});
            e.push_back({b, d, c});
        }
}

inline Escena claustro(int cuerdas = 300) {
    constexpr float DOS_PI = 6.2831853F;
    Escena e;
    // El suelo, un cuadrado de 40 m. Dos triángulos.
    doblada(e, 1, 1, [](int i, int j) { return V{40.F * static_cast<float>(i) - 20, 0, 40.F * static_cast<float>(j) - 20}; });
    // En medio, una rosca con relieve: 640 000 triángulos en cinco metros.
    doblada(e, 800, 400, [](int i, int j) {
        const float u = DOS_PI * static_cast<float>(i % 800) / 800, v = DOS_PI * static_cast<float>(j % 400) / 400;
        const float r = 0.7F + 0.05F * std::sin(11 * u) * std::sin(7 * v) + 0.01F * std::sin(73 * u) * std::sin(41 * v);
        const float R = 1.8F + r * std::cos(v);
        return V{R * std::cos(u), 2.6F + R * std::sin(u), r * std::sin(v)};
    });
    // Veinticuatro columnas estriadas, 8192 triángulos cada una.
    for (int k = 0; k < 24; ++k) {
        const float a = DOS_PI * static_cast<float>(k) / 24;
        const V pie{14 * std::cos(a), 0, 14 * std::sin(a)};
        doblada(e, 64, 64, [&](int i, int j) {
            const float u = DOS_PI * static_cast<float>(i % 64) / 64, h = static_cast<float>(j) / 64;
            const float r = 0.45F - 0.1F * h + 0.03F * std::cos(16 * u);
            return pie + V{r * std::cos(u), 7 * h, r * std::sin(u)};
        });
    }
    // Cuerdas de lado a lado, dos triángulos largos y finos cada una.
    std::mt19937 azar{17};
    std::uniform_real_distribution<float> uno{0, 1};
    for (int k = 0; k < cuerdas; ++k) {
        const float a = DOS_PI * uno(azar), b = a + 1.5F + 3 * uno(azar);
        const V p{13 * std::cos(a), 3 + 4 * uno(azar), 13 * std::sin(a)}, q{13 * std::cos(b), 3 + 4 * uno(azar), 13 * std::sin(b)};
        const V ancho{0, 0.03F, 0};
        e.push_back({p, q, p + ancho});
        e.push_back({q, q + ancho, p + ancho});
    }
    // Hojas caídas, hasta llegar al millón.
    while (e.size() < 1000000) {
        const V p{38 * uno(azar) - 19, 0.05F * uno(azar), 38 * uno(azar) - 19};
        const auto pico = [&] { return p + V{0.06F * uno(azar), 0.03F * uno(azar), 0.06F * uno(azar)}; };
        const V a = pico(), b = pico(), c = pico();
        e.push_back({a, b, c});
    }
    return e;
}
