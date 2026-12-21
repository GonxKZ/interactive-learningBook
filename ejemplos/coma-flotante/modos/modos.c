#include <fenv.h>
#include <stdio.h>

int main(void) {
    int modos[] = {FE_TONEAREST, FE_TOWARDZERO, FE_UPWARD, FE_DOWNWARD};
    const char *nombres[] = {"al más cercano", "hacia cero", "hacia arriba", "hacia abajo"};
    volatile double a = 0.1, b = 0.2;
    for (int i = 0; i < 4; i++) {
        fesetround(modos[i]);
        double suma = a + b;
        fesetround(FE_TONEAREST);
        printf("%s: %.17g, igual a 0.3: %d\n", nombres[i], suma, suma == 0.3);
    }
}
