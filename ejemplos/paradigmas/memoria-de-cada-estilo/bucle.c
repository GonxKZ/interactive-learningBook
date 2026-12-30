#include <malloc.h>
#include <stdio.h>

#define N 1'000'000
static int velocidades[N];

static long energia_a_la_derecha(const int v[], int n) {
    long suma = 0;
    for (int i = 0; i < n; i++)
        if (v[i] > 0) suma += (long)v[i] * v[i];
    return suma;
}

int main(void) {
    for (int i = 0; i < N; i++) velocidades[i] = i % 2000 - 999;
    size_t antes = mallinfo2().uordblks;
    long suma = energia_a_la_derecha(velocidades, N);
    size_t despues = mallinfo2().uordblks;
    printf("bucle en C           %ld  %zu bytes\n", suma, despues - antes);
}
