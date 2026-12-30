#include <stdio.h>

void borra(int *v, const int *n) {
    for (int i = 0; i < *n; i++) v[i] = 0;
}

void borra_floats(float *v, const int *n) {
    for (int i = 0; i < *n; i++) v[i] = 0;
}

int main() {
    int v[] = {5, 5, 5, 5, 5};
    borra(v, &v[2]);
    for (int i = 0; i < 5; i++) printf("%d ", v[i]);
    puts("");
}
