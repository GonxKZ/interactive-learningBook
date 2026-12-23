// Unas bolas en el suelo, con sombra, pintadas en doce pases. Cada pase es una
// función corriente que recorre filas de píxeles.
#pragma once
#include <array>
#include <cmath>
#include <limits>
#include <stdfloat>

#include "grafo.hpp"

struct Tres {
    float x = 0, y = 0, z = 0;
    friend Tres operator+(Tres a, Tres b) {
        return {a.x + b.x, a.y + b.y, a.z + b.z};
    }
    friend Tres operator-(Tres a, Tres b) {
        return {a.x - b.x, a.y - b.y, a.z - b.z};
    }
    friend Tres operator*(Tres a, float k) { return {a.x * k, a.y * k, a.z * k}; }
};
inline float punto(Tres a, Tres b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Tres unidad(Tres a) { return a * (1 / std::sqrt(punto(a, a))); }
inline Tres cruz(Tres a, Tres b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}

using Cuatro = std::array<std::uint8_t, 4>;
using Luz = std::array<std::float16_t, 4>;

// Una textura vista como filas de píxeles. Fuera del borde repite el borde.
template <class T>
struct Vista {
    T* datos;
    int ancho, alto;
    T& operator()(int x, int y) const {
        return datos[std::size_t(y) * std::size_t(ancho) + std::size_t(x)];
    }
    T borde(int x, int y) const {
        return (*this)(std::clamp(x, 0, ancho - 1), std::clamp(y, 0, alto - 1));
    }
};
template <class T>
Vista<T> ver(Memoria& m, Handle h) {
    const Textura& f = m.forma(h);
    if (f.bytes != int(sizeof(T))) throw std::logic_error{"no es ese formato"};
    return {reinterpret_cast<T*>(m.en(h)), f.ancho, f.alto};
}

constexpr float LEJOS = 1000;
struct Bola {
    Tres centro;
    float radio;
    Tres color;
};
constexpr std::array<Bola, 6> BOLAS{{
    {{-2.6f, 1.0f, 6.0f}, 1.0f, {0.85f, 0.25f, 0.20f}},
    {{0.0f, 1.3f, 7.5f}, 1.3f, {0.90f, 0.80f, 0.30f}},
    {{2.5f, 0.8f, 5.2f}, 0.8f, {0.25f, 0.45f, 0.85f}},
    {{0.9f, 0.4f, 4.2f}, 0.4f, {0.95f, 0.95f, 0.95f}},
    {{-1.1f, 0.5f, 4.4f}, 0.5f, {0.30f, 0.75f, 0.45f}},
    {{4.8f, 2.0f, 11.0f}, 2.0f, {0.70f, 0.50f, 0.80f}},
}};
constexpr Tres OJO{0, 1.6f, -1.5f};
inline const Tres SOL = unidad({-0.5f, 0.8f, -0.45f});  // hacia dónde está

// Distancia al primer sitio donde da un rayo, y a qué: -1 es el suelo.
inline std::pair<float, int> choca(Tres desde, Tres hacia) {
    float cerca = LEJOS;
    int cual = -2;
    if (hacia.y < -1e-5f && desde.y > 0) {
        cerca = std::min(LEJOS, -desde.y / hacia.y);
        cual = -1;
    }
    for (int i = 0; i < int(BOLAS.size()); ++i) {
        const Tres c = desde - BOLAS[std::size_t(i)].centro;
        const float b = punto(c, hacia);
        const float r = BOLAS[std::size_t(i)].radio;
        const float d = b * b - punto(c, c) + r * r;
        if (d < 0) continue;
        const float t = -b - std::sqrt(d);
        if (t > 1e-3f && t < cerca) cerca = t, cual = i;
    }
    return {cerca, cual};
}
inline Tres rayo(int x, int y, int ancho, int alto) {
    const float e = 1.1f / float(alto);
    return unidad({(float(2 * x + 1 - ancho)) * e / 1.0f,
                   (float(alto - 2 * y - 1)) * e, 2.0f});
}
