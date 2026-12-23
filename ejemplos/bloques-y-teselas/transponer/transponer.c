// Transpone una matriz de 4096 × 4096. La fila puede ser más larga, y
// lo que sobra no lo usa nadie. Con teselas de 4096 es una sola, que es
// lo mismo que ir fila a fila.
#include <stdio.h>
#include <stdlib.h>

enum { N = 4096 };

// region: transpon
__attribute__((noinline))
void transpon(float *b, const float *a, int fila, int s) {
    for (int i1 = 0; i1 < N; i1 += s)
        for (int j1 = 0; j1 < N; j1 += s)
            for (int i = i1; i < i1 + s; i += 1)
                for (int j = j1; j < j1 + s; j += 1)
                    b[j * fila + i] = a[i * fila + j];
}
// endregion

int main(int cuantos, char **palabras) {
    if (cuantos < 3) return 1;
    int fila = atoi(palabras[1]), s = atoi(palabras[2]);
    if (fila < N || s < 1 || N % s != 0) return 1;
    size_t bytes = (size_t)N * (size_t)fila * sizeof(float);
    float *a = aligned_alloc(4096, bytes), *b = aligned_alloc(4096, bytes);
    if (!a || !b) return 1;
    for (int i = 0; i < N * fila; i += 1) a[i] = (float)i, b[i] = 0;
    transpon(b, a, fila, s);
    for (int i = 0; i < N; i += 1)
        for (int j = 0; j < N; j += 1)
            if (b[j * fila + i] != a[i * fila + j]) return 1;
    puts("bien");
}
