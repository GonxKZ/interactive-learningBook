#include <stdio.h>

enum color { rojo, verde, azul };

int main(void) {
    enum color c = 5;
    c++;
    printf("%d\n", c);
}
