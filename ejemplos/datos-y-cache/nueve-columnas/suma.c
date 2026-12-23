#include <stdio.h>
#include <stdlib.h>

// Suma los campos partícula a partícula. Cada campo es una columna.
[[gnu::noinline]] float suma(const float *campos, int cuantos, int filas,
                             int separadas) {
    float total = 0;
    for (int fila = 0; fila < filas; fila += 1)
        for (int campo = 0; campo < cuantos; campo += 1)
            total += campos[(long)campo * separadas + fila];
    return total;
}

// Llena la caché de otra cosa, para que la suma empiece de cero.
static volatile char otra[4 << 20];

int main(int, char **palabra) {
    int cuantos = atoi(palabra[1]), separadas = atoi(palabra[2]);
    size_t bytes = (size_t)cuantos * separadas * sizeof(float);
    float *campos = aligned_alloc(4096, (bytes + 4095) / 4096 * 4096);
    for (int i = 0; i < cuantos * separadas; i += 1) campos[i] = 1;
    for (size_t i = 0; i < sizeof otra; i += 64) otra[i] = 1;
    float total = suma(campos, cuantos, 4096, separadas);
    fprintf(stderr, "%.0f\n", total);
}
