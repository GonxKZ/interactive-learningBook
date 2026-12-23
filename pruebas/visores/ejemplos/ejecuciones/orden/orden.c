#include <stdio.h>

static void ordenar(int *v, int n) {
    for (int i = 1; i < n; i++) {
        int pieza = v[i];
        int j = i;
        while (j > 0 && v[j - 1] > pieza) {
            v[j] = v[j - 1];
            j--;
        }
        v[j] = pieza;
    }
}

int main(void) {
    int notas[6] = {7, 3, 9, 1, 8, 4};
    ordenar(notas, 6);
    for (int i = 0; i < 6; i++) printf("%d ", notas[i]);
    printf("\n");
    return 0;
}
