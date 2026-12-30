#include <stdio.h>
#include <stdlib.h>

struct particula {
    double x, velocidad;
};

static struct particula mueve(struct particula p) {
    p.x += p.velocidad;
    if (p.x < 0 || p.x > 1) p.velocidad = -p.velocidad;
    return p;
}

constexpr int CUANTAS = 100'000;
constexpr int PASOS = 300;

// region: paso
#ifdef ARENA
static struct particula dos_zonas[2][CUANTAS];

static void paso(struct particula *de[], int cual) {
    size_t avance = 0;
    for (int i = 0; i < CUANTAS; i++) {
        struct particula *nueva = &dos_zonas[cual % 2][avance++];
        *nueva = mueve(*de[i]);
        de[i] = nueva;
    }
}
#else
static void paso(struct particula *de[], int) {
    for (int i = 0; i < CUANTAS; i++) {
        struct particula *nueva = malloc(sizeof *nueva);
        if (nueva == nullptr) exit(1);
        *nueva = mueve(*de[i]);
        free(de[i]);
        de[i] = nueva;
    }
}
#endif
// endregion

int main(void) {
    static struct particula *particulas[CUANTAS];
    for (int i = 0; i < CUANTAS; i++) {
#ifdef ARENA
        particulas[i] = &dos_zonas[1][i];
#else
        particulas[i] = malloc(sizeof *particulas[i]);
        if (particulas[i] == nullptr) exit(1);
#endif
        *particulas[i] = (struct particula){.x = i / 100000.0, .velocidad = (i % 7 - 3) / 64.0};
    }
    for (int k = 0; k < PASOS; k++) paso(particulas, k);
    double suma = 0;
    for (int i = 0; i < CUANTAS; i++) suma += particulas[i]->x;
    printf("suma de las posiciones: %.6f\n", suma);
}
