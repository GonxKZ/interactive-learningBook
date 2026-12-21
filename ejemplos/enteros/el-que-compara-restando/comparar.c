#include <stdint.h>
#include <stdio.h>

int8_t restar(int8_t a, int8_t b) {
    return (int8_t)(a - b);
}

int main(void) {
    int8_t a = -100;
    int8_t b = 100;
    printf("%d - %d, en ocho bits: %d\n", a, b, restar(a, b));
    printf("restando: %d es %s que %d\n", a, restar(a, b) < 0 ? "menor" : "mayor", b);
    printf("con <:    %d es %s que %d\n", a, a < b ? "menor" : "mayor", b);
}
