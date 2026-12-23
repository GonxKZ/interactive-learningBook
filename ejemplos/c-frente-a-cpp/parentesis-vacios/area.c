#include <stdio.h>

int area();

int main(void) {
    printf("%d\n", area(3));
}

int area(int ancho, int alto) {
    return ancho * alto;
}
