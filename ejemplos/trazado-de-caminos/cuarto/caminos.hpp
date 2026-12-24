#pragma once
#include "cuarto.hpp"

struct Reglas {
    std::size_t rebotes = 64;  // tope
    bool ruleta = false;
};

// Hacia dónde puede salir la luz de un sitio, según de qué esté hecho.
struct Lobulo {
    Vec eje;
    float rugosidad;
};
inline Lobulo lobulo(const Choque& c, Vec llega) {
    if (c.de.material == Material::mate) return {c.normal, 1};
    return {reflejar(llega, c.normal), c.de.rugosidad};
}

struct Cuenta {
    std::vector<double> por_rebote = std::vector<double>(65);
    long long rayos = 0;
};

// region: elige
// Hacia dónde sigue un camino, y cuánta luz deja pasar por ahí.
inline Rebote elige(const Cuarto& cuarto, const Choque& donde, Vec llega,
                    Azar& azar) {
    if (donde.de.material == Material::vidrio)
        return en_vidrio(donde.de, llega, donde.normal, azar);

    const Pared& lampara = cuarto.lampara;
    const auto [eje, rugosidad] = lobulo(donde, llega);
    const Vec hacia = azar() < 0.5F
                          ? hacia_la_lampara(lampara, donde.sitio, azar)
                          : unidad(eje + en_la_esfera(azar) * rugosidad);

    const float suya = densidad_del_material(rugosidad, eje, hacia);
    const float de_la_lampara =
        densidad_de_la_lampara(lampara, donde.sitio, hacia);
    if (punto(hacia, donde.normal) <= 0 || suya <= 0)
        return {hacia, {}, false};  // apunta hacia dentro
    return {hacia, donde.de.color * (suya / ((suya + de_la_lampara) / 2))};
}
// endregion

// region: camino
// La luz que llega al ojo por un camino que se va haciendo al azar.
inline Vec camino(const Cuarto& cuarto, Rayo rayo, const Reglas& reglas,
                  Azar& azar, Cuenta& cuenta) {
    Vec llega;              // la luz que se ha encontrado
    Vec queda = {1, 1, 1};  // la parte que deja pasar el camino hasta aquí
    for (std::size_t rebote = 0; rebote <= reglas.rebotes; ++rebote) {
        Choque cerca;
        ++cuenta.rayos;
        if (!busca(cuarto, rayo, cerca)) break;
        llega = llega + queda * cerca.emite;
        cuenta.por_rebote[rebote] += brillo(queda * cerca.emite);

        const Rebote r = elige(cuarto, cerca, rayo.direccion, azar);
        if (!r.sigue) break;
        queda = queda * r.cuanto;

        // region: ruleta
        if (reglas.ruleta && rebote >= 3) {
            const float mucho = std::max({queda.x, queda.y, queda.z});
            const float sigue = std::min(0.95F, mucho);
            if (azar() >= sigue) break;
            queda = queda * (1 / sigue);
        }
        // endregion
        rayo = {cerca.sitio, r.direccion};
    }
    return llega;
}
// endregion

inline Imagen pinta(const Cuarto& cuarto, int muestras, const Reglas& reglas, Cuenta& cuenta,
                    std::uint64_t semilla = 0) {
    Imagen imagen;
    std::vector<Cuenta> cuentas(static_cast<std::size_t>(imagen.alto));
    por_filas(imagen.alto, [&](int y) {
        for (int x = 0; x < imagen.ancho; ++x) {
            Azar azar(semilla * 100'000 + static_cast<std::uint64_t>(y * imagen.ancho + x + 1));
            Vec suma;
            for (int m = 0; m < muestras; ++m) {
                const Rayo rayo =
                    rayo_del_cuarto(x + azar(), y + azar(), imagen.ancho, imagen.alto);
                suma = suma + camino(cuarto, rayo, reglas, azar, cuentas[static_cast<std::size_t>(y)]);
            }
            imagen.en(x, y) = suma * (1.0F / static_cast<float>(muestras));
        }
    });
    for (const Cuenta& c : cuentas) {
        cuenta.rayos += c.rayos;
        for (std::size_t i = 0; i < c.por_rebote.size(); ++i) cuenta.por_rebote[i] += c.por_rebote[i];
    }
    return imagen;
}
