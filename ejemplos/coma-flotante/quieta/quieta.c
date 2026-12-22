#include <stdio.h>

int main(void) {
    float cerca = 100, lejos = 10000;       /* metros */
    float v = 0.05f, dt = 1.0f / 128;       /* metros por segundo y segundos */
    for (int paso = 0; paso < 12800; paso++) {
        cerca = cerca + v * dt;
        lejos = lejos + v * dt;
    }
    printf("tras 100 segundos: %.4f y %.4f\n", cerca, lejos);
}
