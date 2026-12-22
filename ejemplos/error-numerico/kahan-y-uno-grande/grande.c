#include <math.h>
#include <stdio.h>

float kahan(const float x[], int n) {
    float s = 0, c = 0;
    for (int i = 0; i < n; i++) {
        float y = x[i] - c;
        float t = s + y;
        c = (t - s) - y;
        s = t;
    }
    return s;
}

/* Resta siempre del mayor de los dos. Lo que se debe se suma al final. */
float restando_del_mayor(const float x[], int n) {
    float s = 0, debe = 0;
    for (int i = 0; i < n; i++) {
        float t = s + x[i];
        if (fabsf(s) >= fabsf(x[i])) debe = debe + ((s - t) + x[i]);
        else debe = debe + ((x[i] - t) + s);
        s = t;
    }
    return s + debe;
}

int main(void) {
    float x[] = {1, 100000000, -100000000};
    printf("Kahan:              %g\n", kahan(x, 3));
    printf("restando del mayor: %g\n", restando_del_mayor(x, 3));
}
