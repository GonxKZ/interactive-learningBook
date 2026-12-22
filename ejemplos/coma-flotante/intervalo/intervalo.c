#include <fenv.h>
#include <stdio.h>

int main(void) {
    volatile double a = 0.9, b = 0.3, c = 2.7;
    int modos[] = {FE_DOWNWARD, FE_UPWARD};
    volatile double aa[2], bc[2], resta[2];
    for (int i = 0; i < 2; i++) {
        fesetround(modos[i]);
        aa[i] = a * a;
        bc[i] = b * c;
        resta[i] = aa[i] - bc[i];
    }
    fesetround(FE_DOWNWARD);
    volatile double abajo = aa[0] - bc[1];
    fesetround(FE_UPWARD);
    volatile double arriba = aa[1] - bc[0];
    fesetround(FE_TONEAREST);
    printf("toda la cuenta hacia abajo   %g\n", resta[0]);
    printf("toda la cuenta hacia arriba  %g\n", resta[1]);
    printf("con pares, entre %g y %g\n", abajo, arriba);
}
