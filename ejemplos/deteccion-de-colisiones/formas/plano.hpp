#pragma once
#include <array>
#include <cmath>
#include <span>
#include <vector>

struct Vec2 {
    double x, y;
};
inline Vec2 operator+(Vec2 a, Vec2 b) { return {a.x + b.x, a.y + b.y}; }
inline Vec2 operator-(Vec2 a, Vec2 b) { return {a.x - b.x, a.y - b.y}; }
inline Vec2 operator*(double k, Vec2 a) { return {k * a.x, k * a.y}; }
inline double punto(Vec2 a, Vec2 b) { return a.x * b.x + a.y * b.y; }
inline double cruz(Vec2 a, Vec2 b) { return a.x * b.y - a.y * b.x; }
inline double largo(Vec2 a) { return std::hypot(a.x, a.y); }

using Poligono = std::vector<Vec2>;  // esquinas en sentido antihorario

// Una caja de ancho por alto, girada y con el centro en `c`.
inline Poligono caja(Vec2 c, double ancho, double alto, double grados) {
    const double g = grados * 3.141592653589793 / 180;
    const Vec2 u{std::cos(g) * ancho / 2, std::sin(g) * ancho / 2};
    const Vec2 v{-std::sin(g) * alto / 2, std::cos(g) * alto / 2};
    return {c - u - v, c + u - v, c + u + v, c - u + v};
}
