// Lo justo de vectores y giros en tres dimensiones.
#pragma once
#include <cmath>

struct Vec {
    double x = 0, y = 0, z = 0;
};
inline Vec operator+(Vec a, Vec b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline Vec operator-(Vec a, Vec b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline Vec operator*(Vec a, double k) { return {a.x * k, a.y * k, a.z * k}; }
inline double punto(Vec a, Vec b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Vec cruz(Vec a, Vec b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
inline double largo(Vec a) { return std::sqrt(punto(a, a)); }

struct Giro {  // un cuaternión de largo uno
    double w = 1;
    Vec v;
};
inline Giro operator*(Giro a, Giro b) {
    return {a.w * b.w - punto(a.v, b.v), b.v * a.w + a.v * b.w + cruz(a.v, b.v)};
}
inline Giro al_reves(Giro q) { return {q.w, q.v * -1}; }
inline Vec girar(Giro q, Vec v) { return (q * Giro{0, v} * al_reves(q)).v; }

// La orientación después de girar h segundos a velocidad w.
inline Giro avanzar(Giro q, Vec w, double h) {
    Giro d = Giro{0, w} * q;
    q = {q.w + d.w * h / 2, q.v + d.v * (h / 2)};
    double l = std::sqrt(q.w * q.w + punto(q.v, q.v));
    return {q.w / l, q.v * (1 / l)};
}
