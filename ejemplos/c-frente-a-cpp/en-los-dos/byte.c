#include <stdio.h>

enum color : unsigned char { rojo, verde, azul };

int main(void) {
    enum color c = (enum color)300;
    printf("%d\n", c);
    printf("ocupa %zu byte\n", sizeof c);
}
