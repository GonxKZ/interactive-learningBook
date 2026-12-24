#pragma once
#include <algorithm>
#include <cmath>
#include <numbers>

struct V {
    double x, y, z;
};
inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline V operator*(V a, double k) { return {a.x * k, a.y * k, a.z * k}; }
inline double punto(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V unidad(V a) { return a * (1 / std::sqrt(punto(a, a))); }

using std::numbers::pi;

// region: espejos
// Cuántos espejitos miran hacia h. Con a = rugosidad².
inline double espejos(double nh, double a) {
    const double d = nh * nh * (a * a - 1) + 1;
    return a * a / (pi * d * d);
}
// endregion

// region: tapados
// Qué parte de ellos se ve desde una dirección, sin que otro la tape.
inline double vistos(double nx, double a) {
    return 2 * nx / (nx + std::sqrt(a * a + (1 - a * a) * nx * nx));
}
// endregion

// region: fresnel
// Qué parte de la luz refleja cada uno. f0 es la que refleja de frente.
inline double fresnel(double vh, double f0) {
    return f0 + (1 - f0) * std::pow(1 - vh, 5);
}
// endregion

// region: brillo
// n es la normal, l va hacia la luz y v hacia los ojos.
inline double brillo(V n, V l, V v, double rugosidad, double f0) {
    const double nl = punto(n, l), nv = punto(n, v);
    if (nl <= 0 || nv <= 0) return 0;
    const V h = unidad(l + v);
    const double a = rugosidad * rugosidad;
    return espejos(punto(n, h), a) * vistos(nl, a) * vistos(nv, a) *
           fresnel(punto(v, h), f0) / (4 * nl * nv);
}
// endregion
