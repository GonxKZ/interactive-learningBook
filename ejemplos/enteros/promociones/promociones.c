#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint8_t a = 255;
    printf("a + 1 = %d\n", a + 1);
    a = a + 1;
    printf("a = %d\n", a);

    uint8_t b = 0b00001111;
    printf("¿~b es 11110000? %s\n", ~b == 0b11110000 ? "sí" : "no");
    printf("~b = %d\n", ~b);
}
