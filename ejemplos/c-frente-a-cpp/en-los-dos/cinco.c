#include <stdio.h>

enum color { rojo, verde, azul };

int main(void) {
    enum color c = 5;
    printf("%d\n", c);
    c++;
    printf("%d\n", c);
}
