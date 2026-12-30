// Dónde se van los ciclos de `con_salto`. Cada lista de vecinas se prueba
// tal como sale y con las que están cerca delante, y la distancia se
// calcula en el bucle o se trae ya hecha.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

#include "ciclos.h"

#define CELDAS 2000
#define VECINAS 36
#define RIGIDEZ 64.0f

typedef struct {
    float x, y;
} Punto;

Punto con_salto(Punto p, const Punto *v, int n); // en fuerzas.c

[[gnu::noinline]] Punto ya_hecha(Punto p, const Punto *v, const float *r2, int n) {
    Punto fuerza = {0, 0};
    for (int j = 0; j < n; j++) {
        if (r2[j] < 1.0f) {
            float w = 1.0f - r2[j];
            float f = RIGIDEZ * w * w;
            fuerza.x = fuerza.x + f * (p.x - v[j].x);
            fuerza.y = fuerza.y + f * (p.y - v[j].y);
        }
    }
    return fuerza;
}

static Punto centro[CELDAS], lista[2][CELDAS][VECINAS];
static float distancia[2][CELDAS][VECINAS];
Punto fuerza[CELDAS]; // sin `static`, para que no se quite la cuenta

float entre(float a, float b) {
    return a + (b - a) * (rand() / 2147483648.0f);
}

void reparte(void) {
    for (int i = 0; i < CELDAS; i++) {
        centro[i] = (Punto){entre(1, 2), entre(1, 2)};
        int delante = 0, detras = VECINAS;
        for (int j = 0; j < VECINAS; j++) {
            Punto q = {entre(0, 3), entre(0, 3)};
            float dx = centro[i].x - q.x, dy = centro[i].y - q.y;
            float r2 = dx * dx + dy * dy;
            int sitio = r2 < 1.0f ? delante++ : --detras;
            lista[0][i][j] = lista[1][i][sitio] = q;
            distancia[0][i][j] = distancia[1][i][sitio] = r2;
        }
    }
}

double mide(int separadas, int hecha) {
    double menor = 1e12;
    for (int vez = 0; vez < 200; vez++) {
        reparte(); // nuevas cada vez, para que nadie se las aprenda
        double antes = nanosegundos();
        for (int i = 0; i < CELDAS; i++)
            fuerza[i] = hecha ? ya_hecha(centro[i], lista[separadas][i],
                                         distancia[separadas][i], VECINAS)
                              : con_salto(centro[i], lista[separadas][i], VECINAS);
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    return menor / CELDAS / VECINAS / un_ciclo();
}

int main(void) {
    printf("ciclos por pareja   mezcladas   las de cerca delante\n");
    for (int hecha = 0; hecha < 2; hecha++)
        printf("%s%10.1f%23.1f\n", hecha ? "r2 ya calculada    " : "r2 en el bucle     ",
               mide(0, hecha), mide(1, hecha));
}
