#include <math.h>
#include <stdint.h>
#include <stdio.h>

#define N 4096

struct particula {
    float x, y;
};

struct particula p[N];

uint32_t mulberry32(uint32_t *estado) {
    uint32_t z = (*estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}

float al_azar(uint32_t *estado) { return (mulberry32(estado) >> 8) / 16777216.0f; }

/* Lo que la partícula j empuja a la i en horizontal. Es 0 si están lejos. */
float empujon(struct particula i, struct particula j) {
    float dx = i.x - j.x, dy = i.y - j.y;
    float r2 = dx * dx + dy * dy;
    if (r2 >= 1) return 0;
    float w = 1 - r2;
    return 64 * w * w * dx;
}

int main(void) {
    uint32_t estado = 2026;
    float lado = sqrtf(N / 4.0f);
    for (int i = 0; i < N; i++) {
        p[i].x = al_azar(&estado) * lado;
        p[i].y = al_azar(&estado) * lado;
        al_azar(&estado);                       /* las dos velocidades, que aquí no hacen falta */
        al_azar(&estado);
    }

    int distintas = 0, fuera = 0, mas_vecinas = 0;
    double mayor_parte = 0;
    for (int i = 0; i < N; i++) {
        float ida = 0, vuelta = 0;
        double absolutos = 0;
        int vecinas = 0;
        for (int j = 0; j < N; j++) {
            float f = j == i ? 0 : empujon(p[i], p[j]);
            ida = ida + f;
            absolutos = absolutos + fabsf(f);
            if (f != 0) vecinas = vecinas + 1;
        }
        for (int j = N - 1; j >= 0; j--) vuelta = vuelta + (j == i ? 0 : empujon(p[i], p[j]));

        double nu = vecinas * 0x1p-24;
        double permitida = 2 * nu / (1 - nu) * absolutos;
        double diferencia = fabs((double)ida - vuelta);
        if (diferencia != 0) {
            distintas = distintas + 1;
            if (distintas == 1) {
                printf("la partícula %d tiene %d vecinas\n", i, vecinas);
                printf("  la empujan %.7f en un orden y %.7f en el otro\n", ida, vuelta);
                printf("  la diferencia es %.7f y se permiten %.7f\n", diferencia, permitida);
            }
        }
        if (diferencia > permitida) fuera = fuera + 1;
        if (vecinas > 0 && diferencia / permitida > mayor_parte) mayor_parte = diferencia / permitida;
        if (vecinas > mas_vecinas) mas_vecinas = vecinas;
    }
    printf("de %d partículas, %d no coinciden y %d se salen de lo permitido\n", N, distintas, fuera);
    printf("la que más se acerca gasta el %.0f %% de su margen\n", 100 * mayor_parte);
    printf("la más rodeada tiene %d vecinas\n", mas_vecinas);
}
