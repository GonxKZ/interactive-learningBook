#include <stdio.h>
#include <xmmintrin.h>

void probar(volatile float x, volatile float y) {
    volatile float resta = x - y;
    printf("  x != y es %d, x - y es %g, 1 / (x - y) es %g\n", x != y, resta, 1 / resta);
}

int main(void) {
    float x = 1.75e-38f, y = 1.25e-38f;
    printf("con subnormales\n");
    probar(x, y);
    _MM_SET_FLUSH_ZERO_MODE(_MM_FLUSH_ZERO_ON);
    printf("llevando a cero lo que no llega\n");
    probar(x, y);
}
