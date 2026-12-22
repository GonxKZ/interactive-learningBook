#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint8_t a = 200;
    uint8_t b = 100;
    printf("a + b < a: %s\n", a + b < a ? "avisa" : "no avisa");

    uint8_t suma = a + b;
    printf("suma < a:  %s\n", suma < a ? "avisa" : "no avisa");
}
