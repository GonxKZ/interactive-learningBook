#include <stdio.h>
#include "motor.h"

int main() {
    struct ajustes tierra = {.gravedad = 9.8f, .viento = 1.8f};
    printf("con viento, %.2f m\n", caida(&tierra, sizeof tierra, 2));
}
