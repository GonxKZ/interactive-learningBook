#include <stdio.h>
#include <stdlib.h>

int cabe_uno_mas(int cuenta) {
    return cuenta + 1 > cuenta;
}

int main(int cuantos, char **textos) {
    for (int i = 1; i < cuantos; i++) {
        printf("%s: %d\n", textos[i], cabe_uno_mas(atoi(textos[i])));
    }
}
