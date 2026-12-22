#include <float.h>
#include <stdio.h>

int main(void) {
    double x = 1;
    int paso = 0;
    while (x >= DBL_MIN) {
        x = x * 0.9;
        paso++;
    }
    printf("en el paso %d entra en el hueco y vale %g\n", paso, x);
    while (x * 0.9 != x) {
        x = x * 0.9;
        paso++;
    }
    printf("en el paso %d deja de bajar y vale %g\n", paso, x);
}
