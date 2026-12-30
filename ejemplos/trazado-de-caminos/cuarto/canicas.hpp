#pragma once
#include "basico.hpp"

// region: rayo
struct Rayo {
    Vec origen;
    Vec direccion;  // mide 1
};

struct Impacto {
    float t = 1e30F;  // a cuánto está, siguiendo el rayo
    Vec sitio;
    Vec normal;       // mira hacia fuera de la canica
    int canica = -1;
};
// endregion

enum class Material { mate, metal, vidrio };

struct Canica {
    Vec centro;
    float radio;
    Material material = Material::mate;
    Vec color;
    float rugosidad = 0;
};

// region: choque
inline bool choca(const Canica& c, const Rayo& rayo, float desde,
                  Impacto& cerca) {
    const Vec al_centro = c.centro - rayo.origen;
    const float mitad = punto(rayo.direccion, al_centro);
    const float dentro =
        mitad * mitad - punto(al_centro, al_centro) + c.radio * c.radio;
    if (dentro < 0) return false;  // la recta pasa de largo
    const float raiz = std::sqrt(dentro);
    float t = mitad - raiz;        // por donde entra
    if (t <= desde) t = mitad + raiz;  // o por donde sale
    if (t <= desde || t >= cerca.t) return false;
    cerca.t = t;
    cerca.sitio = rayo.origen + rayo.direccion * t;
    cerca.normal = (cerca.sitio - c.centro) * (1 / c.radio);
    return true;
}
// endregion

inline const std::vector<Canica>& mesa() {
    static const std::vector<Canica> canicas = {
        {{0, -200, 0}, 200, Material::mate, {0.55F, 0.5F, 0.45F}},
        {{-2.2F, 1, 0}, 1, Material::mate, {0.7F, 0.25F, 0.2F}},
        {{0, 1, 0}, 1, Material::vidrio, {1, 1, 1}},
        {{2.2F, 1, 0}, 1, Material::metal, {0.85F, 0.8F, 0.7F}, 0.1F},
    };
    return canicas;
}

inline bool busca(const Rayo& rayo, float desde, Impacto& cerca) {
    bool alguna = false;
    const auto& canicas = mesa();
    for (int i = 0; i < static_cast<int>(canicas.size()); ++i)
        if (choca(canicas[static_cast<std::size_t>(i)], rayo, desde, cerca)) {
            cerca.canica = i;
            alguna = true;
        }
    return alguna;
}

// region: camara
// El rayo que pasa por el punto (x, y) de una imagen de ancho por alto.
inline Rayo rayo_del_punto(float x, float y, int ancho, int alto) {
    const Vec ojo = {0, 1.6F, 9};
    const float derecha = (x / static_cast<float>(ancho) - 0.5F) * 6.0F;
    const float arriba = (0.5F - y / static_cast<float>(alto)) * 4.0F;
    const Vec en_la_ventana = {derecha, 1.2F + arriba, 2};
    return {ojo, unidad(en_la_ventana - ojo)};
}
// endregion

inline Vec cielo(Vec direccion) {
    const float altura = 0.5F * (direccion.y + 1);
    return Vec{1, 1, 1} * (1 - altura) + Vec{0.5F, 0.7F, 1} * altura;
}
