#include <stdio.h>

/* Suma n veces el mismo número. */
float con_t(float x, int n) {
    float s = 0, c = 0;
    for (int i = 0; i < n; i++) {
        float y = x - c;
        volatile float t = s + y;
        c = (t - s) - y;
        s = t;
    }
    return s;
}

float con_t_y_llegado(float x, int n) {
    float s = 0, c = 0;
    for (int i = 0; i < n; i++) {
        float y = x - c;
        volatile float t = s + y;
        volatile float llegado = t - s;
        c = llegado - y;
        s = t;
    }
    return s;
}

int main(void) {
    printf("volatile en t:            %.4f\n", con_t(0.1f, 10000000));
    printf("volatile en t y llegado:  %.4f\n", con_t_y_llegado(0.1f, 10000000));
}
