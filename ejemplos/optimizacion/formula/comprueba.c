#include <stdio.h>

unsigned suma(unsigned n);

int main() {
    unsigned a_mano = 0;  // la suma de los menores que n
    unsigned distintas = 0;
    unsigned n = 0;
    do {
        if (suma(n) != a_mano) distintas++;
        a_mano += n;
        n++;
    } while (n != 0);  // después del último número vuelve al 0
    printf("suma(92682) = %u\n", suma(92682));
    printf("suma(92683) = %u\n", suma(92683));
    printf("probados todos los n, distintas: %u\n", distintas);
}
