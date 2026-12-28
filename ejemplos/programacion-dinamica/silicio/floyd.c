#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "ciclos.h"

// region: fila
// Mira si a los n sitios de la fila de i se llega antes pasando por k.
void pasando_por_k(int *de_i, const int *de_k, int hasta_k, int n) {
    for (int j = 0; j < n; j++) {
        int sale = hasta_k + de_k[j];
        de_i[j] = sale < de_i[j] ? sale : de_i[j];
    }
}

void todos_los_pares(int *d, int n) {
    for (int k = 0; k < n; k++)
        for (int i = 0; i < n; i++)
            pasando_por_k(&d[i * n], &d[k * n], d[i * n + k], n);
}
// endregion

int main(void) {
    for (int n = 256; n <= 1024; n *= 2) {
        size_t bytes = sizeof(int) * n * n;
        int *mapa = malloc(bytes), *d = malloc(bytes);
        srand(23);
        for (int i = 0; i < n * n; i++)
            mapa[i] = i % (n + 1) ? 1 + rand() % 1000 : 0;
        double menor = 1e18;
        for (int vez = 0; vez < 2048 / n; vez++) {
            memcpy(d, mapa, bytes);
            double antes = nanosegundos();
            todos_los_pares(d, n);
            double tarda = nanosegundos() - antes;
            menor = tarda < menor ? tarda : menor;
        }
        long suma = 0;
        for (int i = 0; i < n * n; i++)
            suma += d[i];
        printf("%5d pueblos %6.2f ciclos por pareja y k, suma %ld\n", n,
               menor / un_ciclo() / n / n / n, suma);
        free(mapa);
        free(d);
    }
}
