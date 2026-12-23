#include <stdio.h>
#include "motor.h"

int main() {
    struct ajustes tierra = {.gravedad = 9.8f, .rebote = 0.9f};
    printf("en 2 s cae %.2f m\n", caida(&tierra, sizeof tierra, 2));
}
