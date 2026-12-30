// La misma multiplicación de tres maneras. Las tres suman en el mismo
// orden y con los mismos redondeos, así que dan los mismos bits.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { N = 768 };                      // filas y columnas
typedef double Fila[N];

// region: filas
__attribute__((noinline))
void por_filas(Fila *c, Fila *a, Fila *b) {
    for (int i = 0; i < N; i += 1)
        for (int k = 0; k < N; k += 1)
            for (int j = 0; j < N; j += 1)
                c[i][j] += a[i][k] * b[k][j];
}
// endregion

// region: teselas
enum { S = 64 };

__attribute__((noinline))
void por_teselas(Fila *c, Fila *a, Fila *b) {
    for (int i1 = 0; i1 < N; i1 += S)
        for (int k1 = 0; k1 < N; k1 += S)
            for (int j1 = 0; j1 < N; j1 += S)
                for (int i = i1; i < i1 + S; i += 1)
                    for (int k = k1; k < k1 + S; k += 1)
                        for (int j = j1; j < j1 + S; j += 1)
                            c[i][j] += a[i][k] * b[k][j];
}
// endregion

// region: medidas
enum { MC = 192, KC = 256,             // el trozo de a, 384 KiB
       MR = 4, NR = 8 };               // lo que se tiene en registros
typedef double Cuatro __attribute__((vector_size(32)));
// endregion

static double pa[MC * KC] __attribute__((aligned(4096)));
static double pb[KC * N] __attribute__((aligned(4096)));

// region: copiar
// De cuatro en cuatro filas, y de cada columna, los cuatro seguidos.
static void copia_a(Fila *a, int i1, int k1) {
    double *p = pa;
    for (int i = i1; i < i1 + MC; i += MR)
        for (int k = k1; k < k1 + KC; k += 1)
            for (int r = 0; r < MR; r += 1) *p++ = a[i + r][k];
}

// De ocho en ocho columnas, y de cada fila, los ocho seguidos.
static void copia_b(Fila *b, int k1) {
    double *p = pb;
    for (int j = 0; j < N; j += NR)
        for (int k = k1; k < k1 + KC; k += 1, p += NR)
            memcpy(p, &b[k][j], NR * sizeof *p);
}
// endregion

// region: micronucleo
// Ocho registros guardan un trozo de c de 4 × 8 durante todo el bucle.
__attribute__((noinline))
void micronucleo(const double *a, const double *b, double *c) {
    Cuatro r[MR][2];
    for (int i = 0; i < MR; i += 1) memcpy(r[i], c + i * N, 64);
    for (int k = 0; k < KC; k += 1, a += MR, b += NR) {
        Cuatro b0, b1;
        memcpy(&b0, b, 32);
        memcpy(&b1, b + 4, 32);
        for (int i = 0; i < MR; i += 1) {
            r[i][0] += a[i] * b0;
            r[i][1] += a[i] * b1;
        }
    }
    for (int i = 0; i < MR; i += 1) memcpy(c + i * N, r[i], 64);
}
// endregion

// region: empaquetada
__attribute__((noinline))
void por_empaquetada(Fila *c, Fila *a, Fila *b) {
    for (int k1 = 0; k1 < N; k1 += KC) {
        copia_b(b, k1);
        for (int i1 = 0; i1 < N; i1 += MC) {
            copia_a(a, i1, k1);
            for (int j = 0; j < N; j += NR)
                for (int i = 0; i < MC; i += MR)
                    micronucleo(pa + i * KC, pb + j * KC,
                                &c[i1 + i][j]);
        }
    }
}
// endregion

static uint64_t resumen(Fila *c) {
    uint64_t suma = 0;
    for (int i = 0; i < N; i += 1)
        for (int j = 0; j < N; j += 1) {
            uint64_t bits;
            memcpy(&bits, &c[i][j], sizeof bits);
            suma = (suma ^ bits) * 0x100000001b3u;
        }
    return suma;
}

int main(int cuantos, char **palabras) {
    if (cuantos < 2) return 1;
    Fila *a = aligned_alloc(4096, sizeof(Fila[N]));
    Fila *b = aligned_alloc(4096, sizeof(Fila[N]));
    Fila *c = aligned_alloc(4096, sizeof(Fila[N]));
    if (!a || !b || !c) return 1;
    for (int i = 0; i < N; i += 1)
        for (int j = 0; j < N; j += 1) {
            a[i][j] = 1.0 / (1 + (i * 31 + j) % 97);
            b[i][j] = 1.0 / (1 + (i * 17 + j) % 89);
            c[i][j] = 0;
        }
    switch (palabras[1][0]) {
        case 'f': por_filas(c, a, b); break;
        case 't': por_teselas(c, a, b); break;
        case 'e': por_empaquetada(c, a, b); break;
        default: return 1;
    }
    printf("%-12s %016llx\n", palabras[1],
           (unsigned long long)resumen(c));
}
