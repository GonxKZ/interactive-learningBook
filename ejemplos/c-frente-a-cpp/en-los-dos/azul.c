#include <stdio.h>

enum color { rojo, verde, azul };

int main(void) {
    enum color c = verde;
    c = static_cast<color>(c + 1);
    printf("%d\n", c);
}
