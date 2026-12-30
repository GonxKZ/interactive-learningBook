#pragma once
#include "plano.hpp"

// region: apoyo
// La esquina que más avanza en la dirección `d`.
inline Vec2 apoyo(const Poligono& p, Vec2 d) {
    Vec2 mejor = p[0];
    for (const Vec2 v : p)
        if (punto(v, d) > punto(mejor, d)) mejor = v;
    return mejor;
}
// endregion

struct Vertice {
    Vec2 a, b;  // de qué esquina de cada polígono sale
    Vec2 r;     // la resta, b - a
    double peso = 1;
};

struct Cercanos {
    double distancia;
    Vec2 a, b;
    int vueltas;
    std::vector<Vertice> simplex;
};

// Deja en `s` solo los vértices que hacen falta para el punto más próximo al
// origen, con sus pesos.
inline void recortarSegmento(std::vector<Vertice>& s) {
    const Vec2 e = s[1].r - s[0].r;
    const double v = -punto(s[0].r, e), u = punto(s[1].r, e);
    if (v <= 0) {
        s = {s[0]};
        s[0].peso = 1;
    } else if (u <= 0) {
        s = {s[1]};
        s[0].peso = 1;
    } else {
        s[0].peso = u / (u + v);
        s[1].peso = v / (u + v);
    }
}

inline Vec2 mezcla(const std::vector<Vertice>& s) {
    Vec2 p{0, 0};
    for (const Vertice& v : s) p = p + v.peso * v.r;
    return p;
}

// region: triangulo
inline void recortarTriangulo(std::vector<Vertice>& s) {
    const double total = cruz(s[1].r - s[0].r, s[2].r - s[0].r);
    const double u = cruz(s[1].r, s[2].r) / total;
    const double v = cruz(s[2].r, s[0].r) / total;
    const double w = cruz(s[0].r, s[1].r) / total;
    if (total != 0 && u > 0 && v > 0 && w > 0) {
        // El origen está dentro.
        s[0].peso = u, s[1].peso = v, s[2].peso = w;
        return;
    }
    // Si no, el punto más próximo está en uno de los tres lados.
    std::vector<Vertice> mejor;
    for (std::size_t i = 0; i < 3; ++i) {
        std::vector<Vertice> lado{s[i], s[(i + 1) % 3]};
        recortarSegmento(lado);
        if (mejor.empty() || largo(mezcla(lado)) < largo(mezcla(mejor)))
            mejor = lado;
    }
    s = mejor;
}
// endregion

// region: gjk
template <class F>
Cercanos gjk(const Poligono& a, const Poligono& b, F contar) {
    std::vector<Vertice> s{{a[0], b[0], b[0] - a[0]}};
    int vueltas = 1;
    for (;; ++vueltas) {
        const std::vector<Vertice> antes = s;
        if (s.size() == 2) recortarSegmento(s);
        if (s.size() == 3) recortarTriangulo(s);
        const Vec2 p = mezcla(s);
        contar(vueltas, antes, s, p);
        if (s.size() == 3) break;  // el origen está dentro: se tocan
        const Vec2 d = Vec2{} - p;
        // El apoyo de la resta es la resta de los apoyos.
        const Vec2 enA = apoyo(a, p), enB = apoyo(b, d);
        const Vertice nuevo{enA, enB, enB - enA};
        // Si no se acerca más al origen, ya está.
        if (punto(nuevo.r - p, d) <= 1e-12) break;
        s.push_back(nuevo);
    }
    Cercanos c{0, {0, 0}, {0, 0}, vueltas, s};
    for (const Vertice& v : s) {
        c.a = c.a + v.peso * v.a;
        c.b = c.b + v.peso * v.b;
    }
    if (s.size() < 3) c.distancia = largo(c.b - c.a);
    return c;
}
// endregion

inline Cercanos gjk(const Poligono& a, const Poligono& b) {
    return gjk(a, b, [](int, const auto&, const auto&, Vec2) {});
}
