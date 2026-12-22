#include <fenv.h>
#include <stdio.h>

int main(void) {
    int modos[] = {FE_TONEAREST, FE_TOWARDZERO, FE_UPWARD, FE_DOWNWARD};
    const char *nombres[] = {"al más cercano", "hacia cero", "hacia arriba", "hacia abajo"};
    volatile double a = 0.1, b = 0.2, c = 0.3;
    for (int i = 0; i < 4; i++) {
        fesetround(modos[i]);
        double ab = a + b;
        double ac = a + c;
        fesetround(FE_TONEAREST);
        printf("%s\n", nombres[i]);
        printf("  0.1 + 0.2 da %.17g, igual a 0.3: %d\n", ab, ab == 0.3);
        printf("  0.1 + 0.3 da %.17g, igual a 0.4: %d\n", ac, ac == 0.4);
    }
}
