#pragma once
// Las tres canicas dentro de un cuarto cerrado, con una lámpara cuadrada en el techo.
#include "materiales.hpp"

struct Pared {
    Vec esquina, u, v;  // los dos lados
    Vec color;
    float emite = 0;
    Vec normal = unidad(cruz(u, v));
    float por_u = 1 / punto(u, u);
    float por_v = 1 / punto(v, v);
};

struct Cuarto {
    std::vector<Pared> paredes;
    std::vector<Canica> canicas;
    Pared lampara;
};

// La lámpara da siempre la misma luz en total. Si es más pequeña, brilla más.
inline Cuarto cuarto_con_lampara(float lado) {
    const Vec claro = {0.75F, 0.73F, 0.7F};
    const float izquierda = -3.7F, derecha = 3.7F, techo = 4, fondo = -2.5F, puerta = 7;
    Cuarto c;
    const float ancho = derecha - izquierda, largo_ = puerta - fondo;
    c.paredes = {
        {{izquierda, 0, fondo}, {ancho, 0, 0}, {0, 0, largo_}, claro},      // suelo
        {{izquierda, techo, fondo}, {ancho, 0, 0}, {0, 0, largo_}, claro},  // techo
        {{izquierda, 0, fondo}, {ancho, 0, 0}, {0, techo, 0}, claro},       // fondo
        {{izquierda, 0, puerta}, {ancho, 0, 0}, {0, techo, 0}, claro},      // detrás del ojo
        {{izquierda, 0, fondo}, {0, 0, largo_}, {0, techo, 0}, {0.65F, 0.12F, 0.1F}},
        {{derecha, 0, fondo}, {0, 0, largo_}, {0, techo, 0}, {0.12F, 0.35F, 0.55F}},
    };
    c.lampara = {{-lado / 2, techo - 0.01F, 0.5F - lado / 2}, {lado, 0, 0}, {0, 0, lado},
                 {}, 16 / (lado * lado)};
    c.paredes.push_back(c.lampara);
    c.canicas = {
        {{-2.2F, 1, 0}, 1, Material::mate, {0.7F, 0.6F, 0.25F}},
        {{0, 1, 0}, 1, Material::vidrio, {1, 1, 1}},
        {{2.2F, 1, 0}, 1, Material::metal, {0.85F, 0.8F, 0.7F}, 0.1F},
    };
    return c;
}

struct Choque {
    float t = 1e30F;
    Vec sitio, normal;
    Canica de;         // su material y su color
    float emite = 0;
};

inline bool choca(const Pared& p, const Rayo& rayo, float desde, Choque& cerca) {
    const float baja = punto(rayo.direccion, p.normal);
    if (std::abs(baja) < 1e-7F) return false;
    const float t = punto(p.esquina - rayo.origen, p.normal) / baja;
    if (t <= desde || t >= cerca.t) return false;
    const Vec sitio = rayo.origen + rayo.direccion * t;
    const Vec d = sitio - p.esquina;
    const float a = punto(d, p.u) * p.por_u;
    const float b = punto(d, p.v) * p.por_v;
    if (a < 0 || a > 1 || b < 0 || b > 1) return false;
    cerca = {t, sitio, baja < 0 ? p.normal : -p.normal,
             {{}, 0, Material::mate, p.color, 1}, p.emite};
    return true;
}

inline bool busca(const Cuarto& cuarto, const Rayo& rayo, Choque& cerca) {
    const float desde = 0.001F;
    bool alguna = false;
    for (const Pared& p : cuarto.paredes) alguna |= choca(p, rayo, desde, cerca);
    for (const Canica& c : cuarto.canicas) {
        Impacto i;
        i.t = cerca.t;
        if (!choca(c, rayo, desde, i)) continue;
        cerca = {i.t, i.sitio, i.normal, c, 0};
        alguna = true;
    }
    return alguna;
}

inline Rayo rayo_del_cuarto(float x, float y, int ancho, int alto) {
    const Vec ojo = {0, 1.9F, 6.8F};
    const float derecha = (x / static_cast<float>(ancho) - 0.5F) * 6.9F;
    const float arriba = (0.5F - y / static_cast<float>(alto)) * 4.3F;
    return {ojo, unidad(Vec{derecha, 1.9F + arriba, 0.8F} - ojo)};
}

// region: hacia-la-lampara
// Una dirección hacia un sitio cualquiera de la lámpara.
inline Vec hacia_la_lampara(const Pared& lampara, Vec sitio, Azar& azar) {
    const Vec elegido =
        lampara.esquina + lampara.u * azar() + lampara.v * azar();
    return unidad(elegido - sitio);
}

// Lo probable que es esa dirección. De lejos la lámpara se ve pequeña,
// caben menos direcciones en ella y a cada una le toca más.
inline float densidad_de_la_lampara(const Pared& lampara, Vec sitio,
                                    Vec hacia) {
    Choque toca;
    if (!choca(lampara, {sitio, hacia}, 0.001F, toca)) return 0;
    const float area = largo(lampara.u) * largo(lampara.v);
    return toca.t * toca.t / (std::abs(punto(toca.normal, hacia)) * area);
}
// endregion

// Lo probable que es una dirección con el truco de sumar una esfera a un eje.
// Con rugosidad 1 y la normal como eje sale el coseno partido por pi.
inline float densidad_del_material(float rugosidad, Vec eje, Vec hacia) {
    const float coseno = punto(eje, hacia);
    if (rugosidad == 1) return std::max(0.0F, coseno) * std::numbers::inv_pi_v<float>;
    const float dentro = rugosidad * rugosidad - (1 - coseno * coseno);
    if (coseno <= 0 || dentro <= 0) return 0;
    const float raiz = std::sqrt(dentro);
    const float lejos = coseno + raiz, cerca = coseno - raiz;
    return (lejos * lejos + cerca * cerca) /
           (4 * std::numbers::pi_v<float> * rugosidad * raiz);
}
