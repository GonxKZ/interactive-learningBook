#include <stdio.h>

int total = 0;

void energia_a_la_derecha(const int v[], int n) {
    for (int i = 0; i < n; i++)
        if (v[i] > 0) total += v[i] * v[i];
}

void energia_a_la_izquierda(const int v[], int n) {
    for (int i = 0; i < n; i++)
        if (v[i] < 0) total += v[i] * v[i];
}

int main(void) {
    int v[] = {3, -1, 4, -1, 5, -9, 2, -6};
    energia_a_la_derecha(v, 8);
    printf("a la derecha:   %d\n", total);
    energia_a_la_izquierda(v, 8);
    printf("a la izquierda: %d\n", total);
}
