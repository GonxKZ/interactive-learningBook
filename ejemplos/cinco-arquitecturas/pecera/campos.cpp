// Cuarto programa: un array por campo y un bucle por clase. Las partículas de una clase están en los
// arrays de esa clase, así que el bucle ya sabe qué hacer con cada una sin preguntar nada.
#include <cstdlib>
#include "arquitecturas.h"
#include "clases.hpp"

namespace {

// region: arrays
struct Arrays {
    size_t cuantas;
    uint32_t *id;
    float *x, *y, *vx, *vy;
    float *fx, *fy; // lo que las empujan sus vecinas
    float *brillo;
    uint32_t *color, *edad;
    uint32_t *frio;
    float *propio;
};

Arrays chispas, humos, metrallas;
// endregion
#if CON_BRASA
// region: brasa-arrays
Arrays brasas;
// endregion
#endif

template <typename T> T *pedir(size_t cuantos) {
    return cuantos == 0 ? nullptr : static_cast<T *>(std::calloc(cuantos, sizeof(T)));
}

void crear(Arrays &a, int clase, size_t propias, const partida *p, int total) {
    a.cuantas = 0;
    for (int i = 0; i < total; ++i) a.cuantas += p[i].clase == clase;
    a.id = pedir<uint32_t>(a.cuantas);
    a.x = pedir<float>(a.cuantas);
    a.y = pedir<float>(a.cuantas);
    a.vx = pedir<float>(a.cuantas);
    a.vy = pedir<float>(a.cuantas);
    a.fx = pedir<float>(a.cuantas);
    a.fy = pedir<float>(a.cuantas);
    a.brillo = pedir<float>(a.cuantas);
    a.color = pedir<uint32_t>(a.cuantas);
    a.edad = pedir<uint32_t>(a.cuantas);
    a.frio = pedir<uint32_t>(a.cuantas * PALABRAS_FRIAS);
    a.propio = pedir<float>(a.cuantas * propias);
    size_t j = 0;
    for (int i = 0; i < total; ++i) {
        if (p[i].clase != clase) continue;
        a.id[j] = p[i].id;
        a.x[j] = p[i].x;
        a.y[j] = p[i].y;
        a.vx[j] = p[i].vx;
        a.vy[j] = p[i].vy;
        a.brillo[j] = p[i].brillo;
        a.color[j] = p[i].color;
        a.edad[j] = p[i].edad;
        ++j;
    }
}

void leer(const Arrays &a, partida *por_id) {
    for (size_t j = 0; j < a.cuantas; ++j) {
        partida &d = por_id[a.id[j]];
        d.id = a.id[j];
        d.x = a.x[j];
        d.y = a.y[j];
        d.vx = a.vx[j];
        d.vy = a.vy[j];
        d.brillo = a.brillo[j];
    }
}

void empujar(const Arrays &a, const partida *por_id) {
    for (size_t j = 0; j < a.cuantas; ++j) {
        a.fx[j] = por_id[a.id[j]].fx;
        a.fy[j] = por_id[a.id[j]].fy;
    }
}

} // namespace

// region: fotograma
template <Clase clase> static void mover(const Arrays &a, float lado) {
    const auto [n, id, x, y, vx, vy, fx, fy, brillo, color, edad, frio, propio] = a;
    for (size_t i = 0; i < n; ++i)
        integrar(x[i], y[i], vx[i], vy[i], fx[i], fy[i], brillo[i], lado, regla_de(clase));
}

void campos_fotograma(float lado) {
    mover<Clase::chispa>(chispas, lado);
    mover<Clase::humo>(humos, lado);
    mover<Clase::metralla>(metrallas, lado);
#if CON_BRASA
    // region: brasa
    mover<Clase::brasa>(brasas, lado);
    // endregion
#endif
}
// endregion

void campos_crear(const partida *p, int cuantas) {
    crear(chispas, CHISPA, PROPIAS_CHISPA, p, cuantas);
    crear(humos, HUMO, PROPIAS_HUMO, p, cuantas);
    crear(metrallas, METRALLA, PROPIAS_METRALLA, p, cuantas);
#if CON_BRASA
    // region: brasa-crear
    crear(brasas, BRASA, PROPIAS_BRASA, p, cuantas);
    // endregion
#endif
}

void campos_leer(partida *por_id) {
    leer(chispas, por_id);
    leer(humos, por_id);
    leer(metrallas, por_id);
#if CON_BRASA
    // region: brasa-leer
    leer(brasas, por_id);
    // endregion
#endif
}

void campos_empujar(const partida *por_id) {
    empujar(chispas, por_id);
    empujar(humos, por_id);
    empujar(metrallas, por_id);
#if CON_BRASA
    // region: brasa-empujar
    empujar(brasas, por_id);
    // endregion
#endif
}
