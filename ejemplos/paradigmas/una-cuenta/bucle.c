#include <stdio.h>

// region: funcion
int energia_a_la_derecha(const int v[], int n) {
    int suma = 0;
    for (int i = 0; i < n; i++) {
        if (v[i] > 0) {
            suma += v[i] * v[i];
        }
    }
    return suma;
}
// endregion

int main(void) {
    int v[] = {3, -1, 4, -1, 5, -9, 2, -6};
    printf("%d\n", energia_a_la_derecha(v, 8));
}
