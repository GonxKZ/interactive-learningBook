/*
 * Segundo programa, en C: todas las partículas en un mismo array, cada una con un campo que dice de qué
 * clase es, y una tabla de punteros a función en la que ese campo es el índice.
 */
#include <stdlib.h>
#include "arquitecturas.h"

/* region: particula */
struct particula {
    uint8_t clase;
    uint32_t id;
    float x, y, vx, vy;
    float fx, fy; /* lo que la empujan sus vecinas */
    float brillo;
    uint32_t color, edad;
#if PALABRAS_FRIAS > 0
    uint32_t frio[PALABRAS_FRIAS];
#endif
    union {
        float chispa[PROPIAS_CHISPA];
        float humo[PROPIAS_HUMO];
        float metralla[PROPIAS_METRALLA];
#if CON_BRASA
        /* region: brasa-union */
        float brasa[PROPIAS_BRASA];
        /* endregion */
#endif
    } propio;
};
/* endregion */

/* Las mismas cuentas que clases.hpp, en C: allí hay referencias y aquí punteros. */
static bool rebotar(float *x, float *v, float lado, float restitucion) {
    bool rebota = false;
    if (*x < 0.0f) {
        *x = -*x;
        *v = -*v;
        rebota = true;
    }
    if (*x > lado) {
        *x = (lado + lado) - *x;
        *v = -*v;
        rebota = true;
    }
    if (rebota) *v = *v * restitucion;
    return rebota;
}

struct regla {
    float gravedad, arrastre, restitucion, escala_fuerza;
};

static void integrar(struct particula *p, float lado, struct regla r) {
    constexpr float DT = 1.0f / 128.0f;
    p->vx = p->vx + (p->fx * r.escala_fuerza) * DT;
    p->vy = p->vy + (p->fy * r.escala_fuerza - r.gravedad) * DT;
    if (r.arrastre != 1.0f) {
        p->vx = p->vx * r.arrastre;
        p->vy = p->vy * r.arrastre;
    }
    p->x = p->x + p->vx * DT;
    p->y = p->y + p->vy * DT;
    const bool en_x = rebotar(&p->x, &p->vx, lado, r.restitucion);
    const bool en_y = rebotar(&p->y, &p->vy, lado, r.restitucion);
    p->brillo = en_x || en_y ? 1.0f : p->brillo * (127.0f / 128.0f);
}

static void mover_chispa(struct particula *p, float lado) { integrar(p, lado, (struct regla){1.0f, 1.0f, 1.0f, 1.0f}); }

static void mover_humo(struct particula *p, float lado) { integrar(p, lado, (struct regla){-0.5f, 127.0f / 128.0f, 0.5f, 1.0f}); }

static void mover_metralla(struct particula *p, float lado) { integrar(p, lado, (struct regla){4.0f, 1.0f, 0.75f, 0.25f}); }

#if CON_BRASA
/* region: brasa */
static void mover_brasa(struct particula *p, float lado) { integrar(p, lado, (struct regla){0.25f, 255.0f / 256.0f, 0.875f, 0.5f}); }
/* endregion */
#endif

/* region: tabla */
static void (*const mover[])(struct particula *, float) = {
    mover_chispa,
    mover_humo,
    mover_metralla,
#if CON_BRASA
    /* region: brasa-tabla */
    mover_brasa,
    /* endregion */
#endif
};

static struct particula *particulas;
static size_t cuantas;

void tabla_fotograma(float lado) {
    struct particula *const p = particulas;
    const size_t n = cuantas;
    for (size_t i = 0; i < n; ++i) mover[p[i].clase](&p[i], lado);
}
/* endregion */

void tabla_crear(const struct partida *d, int n) {
    cuantas = (size_t)n;
    particulas = malloc(cuantas * sizeof *particulas);
    for (size_t i = 0; i < cuantas; ++i) {
        particulas[i] = (struct particula){
            .clase = (uint8_t)d[i].clase, .id = d[i].id, .x = d[i].x, .y = d[i].y, .vx = d[i].vx,
            .vy = d[i].vy, .brillo = d[i].brillo, .color = d[i].color, .edad = d[i].edad};
    }
}

void tabla_leer(struct partida *por_id) {
    for (size_t i = 0; i < cuantas; ++i) {
        const struct particula *p = &particulas[i];
        struct partida *d = &por_id[p->id];
        d->id = p->id;
        d->x = p->x;
        d->y = p->y;
        d->vx = p->vx;
        d->vy = p->vy;
        d->brillo = p->brillo;
    }
}

void tabla_empujar(const struct partida *por_id) {
    for (size_t i = 0; i < cuantas; ++i) {
        particulas[i].fx = por_id[particulas[i].id].fx;
        particulas[i].fy = por_id[particulas[i].id].fy;
    }
}

const void *tabla_funciones(void) { return mover; }
