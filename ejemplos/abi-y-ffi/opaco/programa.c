#include <stdio.h>
#include "motor.h"

int main() {
    struct motor *m = motor_crea(9.8f);
    if (!m) return 1;
    printf("en 2 s cae %.2f m\n", motor_caida(m, 2));
    motor_destruye(m);
}
