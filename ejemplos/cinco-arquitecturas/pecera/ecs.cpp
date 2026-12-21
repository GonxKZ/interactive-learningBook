// Quinto programa: entidades, componentes y sistemas. Una entidad es un número; lo que le pasa depende
// de qué componentes tiene. Las que tienen los mismos viven en la misma tabla, con una columna por
// componente, y cada sistema recorre las columnas que necesita de todas las tablas que las tienen.
//
// No hay clases con comportamiento: la gravedad, el freno y el rebote son datos de cada entidad.
#include <cstdlib>
#include "arquitecturas.h"
#include "clases_lab10.hpp"

using namespace particulas_lab10;

namespace {

// region: componentes
struct Posicion { float x, y; };
struct Velocidad { float x, y; };
struct Brillo { float valor; };
struct Peso { float valor; };
struct Freno { float valor; };
struct Rebote { float valor; };
struct Aspecto {
    uint32_t color, edad;
#if PALABRAS_FRIAS > 0
    uint32_t frio[PALABRAS_FRIAS];
#endif
};
// endregion

// region: tabla
struct Tabla {
    size_t cuantas;
    uint32_t *entidad;
    Posicion *posicion;
    Velocidad *velocidad;
    Brillo *brillo;
    Peso *peso;
    Freno *freno; // nulo si las entidades de esta tabla no frenan
    Rebote *rebote;
    Aspecto *aspecto;
    float *propio; // Estela, Volumen, Forma o Ascua: un componente distinto para cada clase
};
// endregion

Tabla tablas[4];
size_t cuantas_tablas;

template <typename T> T *pedir(size_t cuantos) {
    return cuantos == 0 ? nullptr : static_cast<T *>(std::calloc(cuantos, sizeof(T)));
}

void crear(int clase, size_t propias, const partida *p, int total) {
    size_t n = 0;
    for (int i = 0; i < total; ++i) n += p[i].clase == clase;
    if (n == 0) return;
    const ReglaDeClase regla = regla_de(static_cast<Clase>(clase));
    Tabla &t = tablas[cuantas_tablas++];
    t.cuantas = n;
    t.entidad = pedir<uint32_t>(n);
    t.posicion = pedir<Posicion>(n);
    t.velocidad = pedir<Velocidad>(n);
    t.brillo = pedir<Brillo>(n);
    t.peso = pedir<Peso>(n);
    t.freno = regla.arrastre == 1.0f ? nullptr : pedir<Freno>(n);
    t.rebote = pedir<Rebote>(n);
    t.aspecto = pedir<Aspecto>(n);
    t.propio = pedir<float>(n * propias);
    size_t j = 0;
    for (int i = 0; i < total; ++i) {
        if (p[i].clase != clase) continue;
        t.entidad[j] = p[i].id;
        t.posicion[j] = {p[i].x, p[i].y};
        t.velocidad[j] = {p[i].vx, p[i].vy};
        t.brillo[j] = {p[i].brillo};
        t.peso[j] = {regla.gravedad};
        if (t.freno != nullptr) t.freno[j] = {regla.arrastre};
        t.rebote[j] = {regla.restitucion};
        t.aspecto[j].color = p[i].color;
        t.aspecto[j].edad = p[i].edad;
        ++j;
    }
}

// region: sistemas
void caer() {
    for (size_t k = 0; k < cuantas_tablas; ++k) {
        const size_t n = tablas[k].cuantas;
        Velocidad *const v = tablas[k].velocidad;
        const Peso *const peso = tablas[k].peso;
        const float sin_empuje = 0.0f;
        for (size_t i = 0; i < n; ++i) {
            v[i].x = v[i].x + sin_empuje * DT;
            v[i].y = v[i].y + (sin_empuje - peso[i].valor) * DT;
        }
    }
}

void frenar() {
    for (size_t k = 0; k < cuantas_tablas; ++k) {
        const size_t n = tablas[k].cuantas;
        Velocidad *const v = tablas[k].velocidad;
        const Freno *const freno = tablas[k].freno;
        if (freno == nullptr) continue;
        for (size_t i = 0; i < n; ++i) {
            v[i].x = v[i].x * freno[i].valor;
            v[i].y = v[i].y * freno[i].valor;
        }
    }
}

void mover() {
    for (size_t k = 0; k < cuantas_tablas; ++k) {
        const size_t n = tablas[k].cuantas;
        Posicion *const p = tablas[k].posicion;
        const Velocidad *const v = tablas[k].velocidad;
        for (size_t i = 0; i < n; ++i) {
            p[i].x = p[i].x + v[i].x * DT;
            p[i].y = p[i].y + v[i].y * DT;
        }
    }
}

void rebotar_en_las_paredes(float lado) {
    for (size_t k = 0; k < cuantas_tablas; ++k) {
        const size_t n = tablas[k].cuantas;
        Posicion *const p = tablas[k].posicion;
        Velocidad *const v = tablas[k].velocidad;
        const Rebote *const rebote = tablas[k].rebote;
        Brillo *const brillo = tablas[k].brillo;
        for (size_t i = 0; i < n; ++i) {
            const float cuanto = rebote[i].valor;
            const bool en_x = rebotar(p[i].x, v[i].x, lado, cuanto);
            const bool en_y = rebotar(p[i].y, v[i].y, lado, cuanto);
            brillo[i].valor = en_x || en_y ? 1.0f : brillo[i].valor * (127.0f / 128.0f);
        }
    }
}
// endregion

} // namespace

// region: fotograma
void ecs_fotograma(float lado) {
    caer();
    frenar();
    mover();
    rebotar_en_las_paredes(lado);
}
// endregion

void ecs_crear(const partida *p, int cuantas) {
    cuantas_tablas = 0;
    crear(CHISPA, PROPIAS_CHISPA, p, cuantas);
    crear(HUMO, PROPIAS_HUMO, p, cuantas);
    crear(METRALLA, PROPIAS_METRALLA, p, cuantas);
#if CON_BRASA
    // region: brasa
    crear(BRASA, PROPIAS_BRASA, p, cuantas);
    // endregion
#endif
}

void ecs_leer(partida *por_id) {
    for (size_t k = 0; k < cuantas_tablas; ++k) {
        const Tabla &t = tablas[k];
        for (size_t j = 0; j < t.cuantas; ++j) {
            partida &d = por_id[t.entidad[j]];
            d.id = t.entidad[j];
            d.x = t.posicion[j].x;
            d.y = t.posicion[j].y;
            d.vx = t.velocidad[j].x;
            d.vy = t.velocidad[j].y;
            d.brillo = t.brillo[j].valor;
        }
    }
}
