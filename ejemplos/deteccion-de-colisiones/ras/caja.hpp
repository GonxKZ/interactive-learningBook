#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <random>
#include <vector>

struct Vec3 {
    float x, y, z;
};

// region: caja
struct Caja {
    Vec3 desde;  // la esquina de números más bajos
    Vec3 hasta;  // la de números más altos
};

Caja unir(const Caja& a, const Caja& b) {
    return {{std::min(a.desde.x, b.desde.x),
             std::min(a.desde.y, b.desde.y),
             std::min(a.desde.z, b.desde.z)},
            {std::max(a.hasta.x, b.hasta.x),
             std::max(a.hasta.y, b.hasta.y),
             std::max(a.hasta.z, b.hasta.z)}};
}

float area(const Caja& c) {
    const float x = c.hasta.x - c.desde.x;
    const float y = c.hasta.y - c.desde.y;
    const float z = c.hasta.z - c.desde.z;
    return 2.0f * (x * y + y * z + z * x);
}

bool solapan(const Caja& a, const Caja& b) {
    return a.desde.x <= b.hasta.x && b.desde.x <= a.hasta.x &&
           a.desde.y <= b.hasta.y && b.desde.y <= a.hasta.y &&
           a.desde.z <= b.hasta.z && b.desde.z <= a.hasta.z;
}
// endregion

// Un número entre `a` y `b`. Las distribuciones de la biblioteca pueden dar
// valores distintos con cada compilador, y mt19937 no.
inline float entre(std::mt19937& azar, float a, float b) {
    return a + (b - a) * static_cast<float>(azar() / 4294967296.0);
}

// Un barrio de 200 por 200 metros con 9000 cosas de entre 20 cm y 3 metros.
// Dos tercios están amontonadas alrededor de doce sitios, como los muebles.
inline std::vector<Caja> barrio(int cuantas, std::uint32_t semilla) {
    std::mt19937 azar{semilla};
    std::vector<Vec3> sitios(12);
    for (Vec3& s : sitios)
        s = {entre(azar, 15, 185), entre(azar, 0, 10), entre(azar, 15, 185)};
    std::vector<Caja> cajas;
    cajas.reserve(static_cast<std::size_t>(cuantas));
    for (int i = 0; i < cuantas; ++i) {
        Vec3 p{entre(azar, 0, 197), entre(azar, 0, 15), entre(azar, 0, 197)};
        if (i % 3 != 0) {
            const Vec3& s = sitios[azar() % sitios.size()];
            p = {s.x + entre(azar, -12, 12), s.y + entre(azar, 0, 5),
                 s.z + entre(azar, -12, 12)};
        }
        // Al cubo, para que haya muchas pequeñas y pocas grandes.
        const auto lado = [&] {
            const float u = entre(azar, 0, 1);
            return 0.2f + 2.8f * u * u * u;
        };
        const Vec3 t{lado(), lado(), lado()};
        cajas.push_back({p, {p.x + t.x, p.y + t.y, p.z + t.z}});
    }
    return cajas;
}
