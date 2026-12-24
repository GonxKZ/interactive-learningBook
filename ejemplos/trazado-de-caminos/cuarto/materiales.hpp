#pragma once
#include "canicas.hpp"

// region: rebote
struct Rebote {
    Vec direccion;
    Vec cuanto;        // lo que queda de la luz, en cada color
    bool sigue = true;
};
// endregion

// region: reflejar
inline Vec reflejar(Vec v, Vec normal) {
    return v - normal * (2 * punto(v, normal));
}
// endregion

// region: schlick
// Parte de la luz que rebota en un vidrio.
// El coseno es el del lado del aire.
inline float schlick(float coseno, float indice) {
    const float de_frente = (1 - indice) / (1 + indice);
    const float r0 = de_frente * de_frente;
    return r0 + (1 - r0) * std::pow(1 - coseno, 5.0F);
}
// endregion

// region: mate
inline Rebote en_mate(const Canica& c, Vec normal, Azar& azar) {
    const Vec hacia = normal + en_la_esfera(azar);
    if (largo(hacia) < 1e-4F) return {normal, c.color};
    return {unidad(hacia), c.color};
}
// endregion

// region: metal
inline Rebote en_metal(const Canica& c, Vec llega, Vec normal,
                       Azar& azar) {
    const Vec espejo = reflejar(llega, normal);
    const Vec hacia = unidad(espejo + en_la_esfera(azar) * c.rugosidad);
    return {hacia, c.color, punto(hacia, normal) > 0};
}
// endregion

// region: vidrio
inline Rebote en_vidrio(const Canica& c, Vec llega, Vec normal,
                        Azar& azar) {
    const float indice = 1.5F;
    const bool entra = punto(llega, normal) < 0;
    const Vec cara = entra ? normal : -normal;
    const float razon = entra ? 1 / indice : indice;

    const float coseno = std::min(1.0F, -punto(llega, cara));
    const float seno = razon * std::sqrt(1 - coseno * coseno);  // Snell
    if (seno >= 1) return {reflejar(llega, cara), c.color};  // no sale

    const float al_otro_lado = std::sqrt(1 - seno * seno);
    const float del_aire = entra ? coseno : al_otro_lado;
    if (azar() < schlick(del_aire, indice))
        return {reflejar(llega, cara), c.color};

    const Vec de_lado = (llega + cara * coseno) * razon;
    return {unidad(de_lado - cara * al_otro_lado), c.color};
}
// endregion

inline Rebote rebota(const Canica& c, Vec llega, Vec normal, Azar& azar) {
    switch (c.material) {
        case Material::mate: return en_mate(c, normal, azar);
        case Material::metal: return en_metal(c, llega, normal, azar);
        case Material::vidrio: return en_vidrio(c, llega, normal, azar);
    }
    return {normal, {}, false};
}

// region: color
inline Vec color(Rayo rayo, float desde, Azar& azar) {
    Vec queda = {1, 1, 1};
    for (int rebote = 0; rebote < 50; ++rebote) {
        Impacto cerca;
        if (!busca(rayo, desde, cerca))
            return queda * cielo(rayo.direccion);
        const Canica& c = mesa()[static_cast<std::size_t>(cerca.canica)];
        const Rebote r = rebota(c, rayo.direccion, cerca.normal, azar);
        if (!r.sigue) return {};
        queda = queda * r.cuanto;
        rayo = {cerca.sitio, r.direccion};
    }
    return {};
}
// endregion

inline Imagen pinta(int muestras, float desde) {
    Imagen imagen;
    por_filas(imagen.alto, [&](int y) {
        for (int x = 0; x < imagen.ancho; ++x) {
            Azar azar(static_cast<std::uint64_t>(y * imagen.ancho + x + 1));
            Vec suma;
            // region: muestras
            for (int m = 0; m < muestras; ++m) {
                const Rayo rayo = rayo_del_punto(
                    x + azar(), y + azar(), imagen.ancho, imagen.alto);
                suma = suma + color(rayo, desde, azar);
            }
            imagen.en(x, y) = suma * (1.0F / static_cast<float>(muestras));
            // endregion
        }
    });
    return imagen;
}
