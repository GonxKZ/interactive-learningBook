#include <float.h>
#include <stdio.h>

int main(void) {
    float eps = 1;
    int vueltas = 0;
    while (1 + eps / 2 > 1) {
        eps = eps / 2;
        vueltas = vueltas + 1;
    }
    printf("la distancia de 1 al siguiente es %g, tras %d mitades\n", eps, vueltas);
    printf("FLT_EPSILON es %g\n", FLT_EPSILON);
    printf("un redondeo se equivoca como mucho en %g del total\n", FLT_EPSILON / 2);
}
