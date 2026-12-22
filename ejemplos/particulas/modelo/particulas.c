// El modelo de partículas del libro, escrito en C. Es la versión de referencia: cualquier otra
// (en TypeScript, con otra disposición en memoria, con SIMD, con hilos o en la GPU) tiene que
// escribir exactamente los mismos bytes que esta para la misma semilla, el mismo número de
// partículas y los mismos pasos. Las reglas están en docs/guias/componentes/particulas.md.
//
// Compilar: gcc -std=c23 -O2 -Wall -Wextra -ffp-contract=off particulas.c -o particulas -lm
// Usar:     ./particulas CUANTAS PASOS SEMILLA              escribe el volcado canónico
//           ./particulas 4096 100 2026 | sha256sum         y esta es su huella

#include <errno.h>
#include <inttypes.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// region: constantes
constexpr float DENSIDAD = 4.0f;      // partículas por unidad de superficie
constexpr float RIGIDEZ = 64.0f;      // lo fuerte que se empujan dos partículas
constexpr float GRAVEDAD = 1.0f;      // hacia abajo
constexpr float DT = 1.0f / 128.0f;   // paso de tiempo: potencia de dos, multiplicar por él es exacto
constexpr long MAXIMO = 1L << 24;     // hasta aquí, (float)cuantas es exacto
// Dos partículas se empujan si están a menos de 1. Las celdas de la rejilla miden 1 de lado.
// endregion

struct particula {
    uint32_t id;
    float x, y;    // posición
    float vx, vy;  // velocidad
};

struct caja {
    int cuantas;
    float lado;              // la caja es el cuadrado [0, lado] × [0, lado]
    int celdas_por_lado;
    struct particula *p;     // ordenadas por celda en el último paso
    struct particula *otra;  // a donde se copian al ordenar
    int *celda;              // la celda de cada partícula
    int *inicio;             // las partículas de la celda c son p[inicio[c]] .. p[inicio[c + 1] - 1]
    int *libre;              // durante el reparto, el siguiente hueco de cada celda
    float *fx, *fy;          // la fuerza sobre cada partícula
};

// region: generador
// mulberry32, el mismo generador que usa el libro en TypeScript (src/domain/azar).
static uint32_t mulberry32(uint32_t *estado) {
    uint32_t z = (*estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}

// Un float en [0, 1): los 24 bits altos divididos entre 2^24. Las dos operaciones son exactas.
static float uniforme(uint32_t *estado) {
    return (float)(mulberry32(estado) >> 8) / 16777216.0f;
}
// endregion

static bool crear(struct caja *caja, int cuantas) {
    caja->cuantas = cuantas;
    caja->lado = sqrtf((float)cuantas / DENSIDAD);
    caja->celdas_por_lado = (int)caja->lado > 0 ? (int)caja->lado : 1;
    size_t n = (size_t)cuantas, celdas = (size_t)caja->celdas_por_lado * (size_t)caja->celdas_por_lado;
    caja->p = malloc(n * sizeof *caja->p);
    caja->otra = malloc(n * sizeof *caja->otra);
    caja->celda = malloc(n * sizeof *caja->celda);
    caja->inicio = malloc((celdas + 1) * sizeof *caja->inicio);
    caja->libre = malloc(celdas * sizeof *caja->libre);
    caja->fx = malloc(n * sizeof *caja->fx);
    caja->fy = malloc(n * sizeof *caja->fy);
    return caja->p && caja->otra && caja->celda && caja->inicio && caja->libre && caja->fx && caja->fy;
}

static void destruir(struct caja *caja) {
    free(caja->p);
    free(caja->otra);
    free(caja->celda);
    free(caja->inicio);
    free(caja->libre);
    free(caja->fx);
    free(caja->fy);
}

// region: llenar
// Cuatro números por partícula, en este orden: x, y, vx, vy. El estado empieza siendo la semilla.
static void llenar(struct caja *caja, uint32_t semilla) {
    uint32_t estado = semilla;
    for (int i = 0; i < caja->cuantas; i++) {
        struct particula *p = &caja->p[i];
        p->id = (uint32_t)i;
        p->x = uniforme(&estado) * caja->lado;
        p->y = uniforme(&estado) * caja->lado;
        p->vx = uniforme(&estado) - 0.5f;
        p->vy = uniforme(&estado) - 0.5f;
    }
}
// endregion

// region: rejilla
static int celda_de(const struct caja *caja, float x, float y) {
    int ultima = caja->celdas_por_lado - 1;
    int cx = (int)x, cy = (int)y;
    if (cx < 0) cx = 0;
    if (cy < 0) cy = 0;
    if (cx > ultima) cx = ultima;  // la última fila y la última columna llegan hasta el borde
    if (cy > ultima) cy = ultima;
    return cy * caja->celdas_por_lado + cx;
}

// Ordenación por recuento: histograma, suma de prefijos y reparto. El reparto es estable: dentro
// de una celda, las partículas quedan en el orden que tenían antes.
static void ordenar_por_celdas(struct caja *caja) {
    int celdas = caja->celdas_por_lado * caja->celdas_por_lado;
    memset(caja->inicio, 0, (size_t)(celdas + 1) * sizeof *caja->inicio);
    for (int i = 0; i < caja->cuantas; i++) {
        caja->celda[i] = celda_de(caja, caja->p[i].x, caja->p[i].y);
        caja->inicio[caja->celda[i] + 1]++;
    }
    for (int c = 0; c < celdas; c++) caja->inicio[c + 1] += caja->inicio[c];
    memcpy(caja->libre, caja->inicio, (size_t)celdas * sizeof *caja->libre);
    for (int i = 0; i < caja->cuantas; i++) caja->otra[caja->libre[caja->celda[i]]++] = caja->p[i];
    struct particula *antes = caja->p;
    caja->p = caja->otra;
    caja->otra = antes;
}
// endregion

// region: fuerza
// Lo que b empuja a a. Depende de r², así que no hace falta ninguna raíz cuadrada.
static void empujar(const struct particula *a, const struct particula *b, float *fx, float *fy) {
    float dx = a->x - b->x, dy = a->y - b->y;
    float r2 = dx * dx + dy * dy;
    if (r2 < 1.0f) {
        float w = 1.0f - r2;
        float f = RIGIDEZ * w * w;
        *fx = *fx + f * dx;
        *fy = *fy + f * dy;
    }
}

// Cada partícula suma lo que le hacen las de las nueve celdas de alrededor, siempre en el mismo
// orden: filas de abajo arriba y, en cada fila, de izquierda a derecha.
static void calcular_fuerzas(struct caja *caja) {
    int n = caja->celdas_por_lado;
    for (int c = 0; c < n * n; c++) {
        int cx = c % n, cy = c / n;
        for (int i = caja->inicio[c]; i < caja->inicio[c + 1]; i++) {
            float fx = 0.0f, fy = 0.0f;
            for (int dy = -1; dy <= 1; dy++) {
                for (int dx = -1; dx <= 1; dx++) {
                    int vx = cx + dx, vy = cy + dy;
                    if (vx < 0 || vy < 0 || vx >= n || vy >= n) continue;
                    int v = vy * n + vx;
                    for (int j = caja->inicio[v]; j < caja->inicio[v + 1]; j++)
                        if (j != i) empujar(&caja->p[i], &caja->p[j], &fx, &fy);
                }
            }
            caja->fx[i] = fx;
            caja->fy[i] = fy;
        }
    }
}
// endregion

// region: integrar
// La parte del movimiento que se ha pasado de la pared vuelve hacia dentro, y la velocidad cambia
// de signo. Basta un rebote mientras nadie recorra más de un lado de la caja en un solo paso.
static void rebotar(float *x, float *v, float lado) {
    if (*x < 0.0f) {
        *x = -*x;
        *v = -*v;
    }
    if (*x > lado) {
        *x = (lado + lado) - *x;
        *v = -*v;
    }
}

// Euler semiimplícito: primero la velocidad y después la posición, con la velocidad nueva.
static void integrar(struct caja *caja) {
    for (int i = 0; i < caja->cuantas; i++) {
        struct particula *p = &caja->p[i];
        p->vx = p->vx + caja->fx[i] * DT;
        p->vy = p->vy + (caja->fy[i] - GRAVEDAD) * DT;
        p->x = p->x + p->vx * DT;
        p->y = p->y + p->vy * DT;
        rebotar(&p->x, &p->vx, caja->lado);
        rebotar(&p->y, &p->vy, caja->lado);
    }
}
// endregion

static void avanzar(struct caja *caja) {
    ordenar_por_celdas(caja);
    calcular_fuerzas(caja);
    integrar(caja);
}

// region: volcado
static uint32_t bits(float f) {
    uint32_t b;
    memcpy(&b, &f, sizeof b);
    return b;
}

// Una línea por partícula, por orden de identificador: el identificador en decimal y los bits de
// x, y, vx y vy en hexadecimal. Así dos versiones se comparan sin redondear nada al escribir.
static void volcar(const struct caja *caja) {
    for (int i = 0; i < caja->cuantas; i++) caja->celda[caja->p[i].id] = i;  // celda ya no hace falta
    for (int id = 0; id < caja->cuantas; id++) {
        const struct particula *p = &caja->p[caja->celda[id]];
        printf("%" PRIu32 " %08" PRIx32 " %08" PRIx32 " %08" PRIx32 " %08" PRIx32 "\n", p->id,
               bits(p->x), bits(p->y), bits(p->vx), bits(p->vy));
    }
}
// endregion

static bool leer(const char *texto, long minimo, long maximo, long *valor) {
    char *fin;
    errno = 0;
    *valor = strtol(texto, &fin, 10);
    return errno == 0 && fin != texto && *fin == '\0' && *valor >= minimo && *valor <= maximo;
}

int main(int argc, char **argv) {
    long cuantas, pasos, semilla;
    if (argc != 4 || !leer(argv[1], 1, MAXIMO, &cuantas) || !leer(argv[2], 0, 1000000000L, &pasos) ||
        !leer(argv[3], 0, UINT32_MAX, &semilla)) {
        fprintf(stderr, "uso: %s CUANTAS PASOS SEMILLA\n", argv[0]);
        fprintf(stderr, "  CUANTAS de 1 a %ld, PASOS de 0 a 1000000000, SEMILLA de 0 a %" PRIu32 "\n",
                MAXIMO, UINT32_MAX);
        return 2;
    }
    struct caja caja;
    if (!crear(&caja, (int)cuantas)) {
        fprintf(stderr, "no hay memoria para %ld partículas\n", cuantas);
        destruir(&caja);
        return 1;
    }
    llenar(&caja, (uint32_t)semilla);
    for (long k = 0; k < pasos; k++) avanzar(&caja);
    volcar(&caja);
    destruir(&caja);
    return 0;
}
