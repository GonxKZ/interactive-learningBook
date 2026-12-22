#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#define CELDAS 20000
#define VECINAS 36 // nueve celdas de lado 1 con cuatro partículas en cada una

typedef struct {
    float x, y;
} Punto;

Punto con_salto(Punto p, const Punto *v, int n); // en fuerzas.c
Punto sin_salto(Punto p, const Punto *v, int n);
Punto con_maximo(Punto p, const Punto *v, int n);

static Punto centro[CELDAS], alrededor[CELDAS][VECINAS], fuerza[3][CELDAS];

double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

float entre(float a, float b) {
    return a + (b - a) * (rand() / 2147483648.0f);
}

int main(void) {
    srand(1);
    int cerca = 0;
    for (int i = 0; i < CELDAS; i++) {
        centro[i] = (Punto){entre(1, 2), entre(1, 2)};
        for (int j = 0; j < VECINAS; j++) {
            Punto q = alrededor[i][j] = (Punto){entre(0, 3), entre(0, 3)};
            float dx = centro[i].x - q.x, dy = centro[i].y - q.y;
            cerca += dx * dx + dy * dy < 1.0f;
        }
    }
    printf("cerca: %.1f %% de las parejas\n", 100.0 * cerca / CELDAS / VECINAS);
    Punto (*suma[])(Punto, const Punto *, int) = {con_salto, sin_salto, con_maximo};
    const char *nombres[] = {"con salto", "sin salto", "con máximo"};
    for (int cual = 0; cual < 3; cual++) {
        double menor = 1e12;
        for (int vez = 0; vez < 40; vez++) {
            double antes = nanosegundos();
            for (int i = 0; i < CELDAS; i++)
                fuerza[cual][i] = suma[cual](centro[i], alrededor[i], VECINAS);
            double tarda = nanosegundos() - antes;
            if (tarda < menor)
                menor = tarda;
        }
        int iguales = memcmp(fuerza[0], fuerza[cual], sizeof fuerza[0]) == 0;
        printf("%s: %.2f ns por pareja, %s\n", nombres[cual], menor / CELDAS / VECINAS,
               iguales ? "mismos bits" : "bits distintos");
    }
}
