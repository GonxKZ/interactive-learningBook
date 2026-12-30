// Desenfoca una imagen en dos pasadas. Cada punto es la media de sus
// tres vecinos a lo ancho y después la de sus tres vecinos a lo alto.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { ANCHO = 2048, ALTO = 2048, FRANJA = 32 };
typedef float Fila[ANCHO];

static void a_lo_ancho(float *sale, const float *entra) {
    for (int x = 1; x < ANCHO - 1; x += 1)
        sale[x] = (entra[x - 1] + entra[x] + entra[x + 1]) / 3;
}

static void a_lo_alto(float *sale, Fila *tmp) {   // tmp[1] es la suya
    for (int x = 1; x < ANCHO - 1; x += 1)
        sale[x] = (tmp[0][x] + tmp[1][x] + tmp[2][x]) / 3;
}

// region: pasadas
__attribute__((noinline))
void por_pasadas(Fila *sale, const Fila *entra) {
    static Fila tmp[ALTO];
    for (int y = 0; y < ALTO; y += 1) a_lo_ancho(tmp[y], entra[y]);
    for (int y = 1; y < ALTO - 1; y += 1) a_lo_alto(sale[y], &tmp[y - 1]);
}
// endregion

// region: franjas
__attribute__((noinline))
void por_franjas(Fila *sale, const Fila *entra) {
    static Fila tmp[FRANJA + 2];           // la franja y una fila más
    for (int f = 1; f < ALTO - 1; f += FRANJA) {   // por cada lado
        int filas = f + FRANJA < ALTO - 1 ? FRANJA : ALTO - 1 - f;
        for (int y = 0; y < filas + 2; y += 1)
            a_lo_ancho(tmp[y], entra[f - 1 + y]);
        for (int y = 0; y < filas; y += 1) a_lo_alto(sale[f + y], &tmp[y]);
    }
}
// endregion

int main(int cuantos, char **palabras) {
    if (cuantos < 2) return 1;
    Fila *entra = aligned_alloc(4096, sizeof(Fila[ALTO]));
    Fila *sale = aligned_alloc(4096, sizeof(Fila[ALTO]));
    if (!entra || !sale) return 1;
    for (int y = 0; y < ALTO; y += 1)
        for (int x = 0; x < ANCHO; x += 1) {
            entra[y][x] = (float)((x * 7 + y * 13) % 256);
            sale[y][x] = 0;
        }
    if (palabras[1][0] == 'p') por_pasadas(sale, entra);
    else por_franjas(sale, entra);
    uint64_t suma = 0;
    for (int y = 0; y < ALTO; y += 1)
        for (int x = 0; x < ANCHO; x += 1) {
            uint32_t bits;
            memcpy(&bits, &sale[y][x], sizeof bits);
            suma = (suma ^ bits) * 0x100000001b3u;
        }
    printf("%-9s %016llx\n", palabras[1], (unsigned long long)suma);
}
