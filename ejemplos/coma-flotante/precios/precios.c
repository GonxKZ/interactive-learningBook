#include <stdio.h>

/* ¿Acaba en binario la fracción centimos/100? Se dobla y se tira la parte entera. */
int exacto(int centimos) {
    int resto = centimos;
    for (int cifra = 1; cifra <= 52; cifra++) resto = resto * 2 % 100;
    return resto == 0;
}

int main(void) {
    int cuantos = 0;
    for (int centimos = 0; centimos < 100; centimos++) {
        if (exacto(centimos)) {
            printf("0,%02d ", centimos);
            cuantos++;
        }
    }
    printf("\nson %d de 100\n", cuantos);
}
