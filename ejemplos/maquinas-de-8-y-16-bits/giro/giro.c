#include <math.h>
#include <stdint.h>
#include <stdio.h>

static int32_t por(int32_t a, int32_t b) {
    return (int32_t)(((int64_t)a * b) >> 16);
}

int main(void) {
    const double grado = 3.14159265358979323846 / 180;
    const int32_t c = (int32_t)lround(cos(grado) * 65536);
    const int32_t s = (int32_t)lround(sin(grado) * 65536);
    int32_t x = 100 * 65536, y = 0;
    float xf = 100, yf = 0;
    const float cf = cosf((float)grado), sf = sinf((float)grado);

    printf("seno de un grado: %.3f pasos, se guarda %d\n",
           sin(grado) * 65536, s);
    puts("vueltas   coma fija        float");
    for (int paso = 1; paso <= 36000; paso++) {
        // region: girar
        int32_t nx = por(x, c) - por(y, s);
        y = por(x, s) + por(y, c);
        x = nx;
        // endregion
        float nxf = xf * cf - yf * sf;
        yf = xf * sf + yf * cf;
        xf = nxf;
        if (paso == 360 || paso == 3600 || paso == 36000)
            printf("%7d   %7.3f  %+.3f   %8.4f\n", paso / 360,
                   hypot(x, y) / 65536, y / 65536.0, hypotf(xf, yf));
    }
}
