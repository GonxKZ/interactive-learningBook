#include <float.h>
#include <stdio.h>

int main(void) {
    volatile double x = 1, antes = 0;
    int paso = 0;
    while (x >= DBL_MIN) {
        x = x * 0.9;
        paso++;
    }
    printf("en el paso %d entra en el hueco y vale %g\n", paso, x);
    while (x != antes) {
        antes = x;
        x = x * 0.9;
        paso++;
    }
    printf("en el paso %d ya no baja y vale %g\n", paso, x);
}
