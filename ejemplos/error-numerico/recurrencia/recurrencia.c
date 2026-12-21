#include <math.h>
#include <stdio.h>

int main(void) {
    float adelante[16];
    adelante[0] = logf(1.2f);
    for (int n = 1; n < 16; n++) adelante[n] = 1.0f / n - 5 * adelante[n - 1];

    float atras[31];
    atras[30] = 0;                                /* a ojo: es un número pequeño */
    for (int n = 30; n > 0; n--) atras[n - 1] = (1.0f / n - atras[n]) / 5;

    printf(" n   hacia delante    hacia atrás\n");
    for (int n = 0; n < 16; n += 3) printf("%2d  %14.8f %14.8f\n", n, adelante[n], atras[n]);
}
